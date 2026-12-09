from django.conf import settings
from django.contrib.auth.models import User
from django.contrib.auth.tokens import default_token_generator
from django.core.mail import send_mail
from django.db import transaction
from django.utils.encoding import force_bytes
from django.utils.http import urlsafe_base64_encode
from rest_framework import generics, status
from rest_framework.decorators import api_view, permission_classes
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.views import TokenObtainPairView

from .models import Cart, CartItem, Category, Order, OrderItem, Product, UserProfile
from .serializers import (
    CartSerializer,
    CategorySerializer,
    PasswordResetConfirmSerializer,
    PasswordResetRequestSerializer,
    ProductSerializer,
    RegisterSerializer,
    StoreTokenObtainPairSerializer,
    UserProfileSerializer,
)


class RegisterView(generics.CreateAPIView):
    """POST: create a new normal user account."""

    queryset = User.objects.all()
    serializer_class = RegisterSerializer
    permission_classes = [AllowAny]

    def create(self, request, *args, **kwargs):
        serializer = self.get_serializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = serializer.save()
        return Response(
            {
                'message': 'Account created successfully.',
                'user': {'id': user.id, 'username': user.username, 'email': user.email},
            },
            status=status.HTTP_201_CREATED,
        )


class PasswordResetRequestView(APIView):
    """POST {email}: email the user a link containing uid + token."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        email = serializer.validated_data['email']

        user = User.objects.filter(email__iexact=email, is_active=True).first()
        if user:
            uid = urlsafe_base64_encode(force_bytes(user.pk))
            token = default_token_generator.make_token(user)
            reset_link = f'{settings.FRONTEND_URL}/reset-password/{uid}/{token}'
            send_mail(
                subject='Ali Store - Password reset',
                message=(
                    f'Hi {user.username},\n\n'
                    f'Use the link below to reset your password:\n{reset_link}\n\n'
                    'If you did not request this, you can ignore this email.'
                ),
                from_email=settings.DEFAULT_FROM_EMAIL,
                recipient_list=[user.email],
            )

        # Same response whether or not the email exists, so accounts can't be discovered.
        return Response(
            {'message': 'If an account with that email exists, a reset link has been sent.'},
            status=status.HTTP_200_OK,
        )


class PasswordResetConfirmView(APIView):
    """POST {uid, token, new_password, new_password2}: set the new password."""

    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PasswordResetConfirmSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response(
            {'message': 'Password has been reset successfully.'},
            status=status.HTTP_200_OK,
        )


class LoginView(TokenObtainPairView):
    """POST {email, password}: returns access + refresh JWT tokens and user info."""

    serializer_class = StoreTokenObtainPairSerializer


@api_view(['GET'])
@permission_classes([AllowAny])
def get_products(request):
    products = Product.objects.select_related('category')
    serializer = ProductSerializer(products, many=True, context={'request': request})
    return Response(serializer.data)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_product(request, pk):
    try:
        product = Product.objects.select_related('category').get(id=pk)
        serializer = ProductSerializer(product, context={'request': request})
        return Response(serializer.data)
    except Product.DoesNotExist:
        return Response({'error': 'Product not found'}, status=404)


@api_view(['GET'])
@permission_classes([AllowAny])
def get_categories(request):
    categories = Category.objects.all()
    serializer = CategorySerializer(categories, many=True)
    return Response(serializer.data)


# ---------------------------------------------------------------- Cart

def _get_cart(user):
    cart, _ = Cart.objects.get_or_create(user=user)
    return cart


def _cart_response(request, cart, message=None, status_code=200):
    cart = Cart.objects.prefetch_related('items__product').get(pk=cart.pk)
    data = {'cart': CartSerializer(cart, context={'request': request}).data}
    if message:
        data['message'] = message
    return Response(data, status=status_code)


def _parse_quantity(value, default=None):
    """Return a positive int, or None if the value is missing/invalid."""
    if value is None or value == '':
        return default
    try:
        quantity = int(value)
    except (TypeError, ValueError):
        return None
    return quantity if quantity >= 1 else None


@api_view(['GET'])
@permission_classes([IsAuthenticated])
def get_cart(request):
    return _cart_response(request, _get_cart(request.user))


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def add_to_cart(request):
    """{product_id, quantity?}: add a product, or increase its quantity if already in the cart."""
    product_id = request.data.get('product_id')
    if not product_id:
        return Response({'error': 'product_id is required'}, status=400)
    quantity = _parse_quantity(request.data.get('quantity'), default=1)
    if quantity is None:
        return Response({'error': 'Quantity must be a whole number of at least 1'}, status=400)
    try:
        product = Product.objects.get(id=product_id)
    except (Product.DoesNotExist, ValueError, TypeError):
        return Response({'error': 'Product not found'}, status=404)

    cart = _get_cart(request.user)
    item, created = CartItem.objects.get_or_create(
        cart=cart, product=product, defaults={'quantity': quantity}
    )
    if not created:
        item.quantity += quantity
        item.save(update_fields=['quantity'])
    return _cart_response(request, cart, 'Product added to cart')


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def update_cart_quantity(request):
    """{item_id, quantity}: set the quantity of one item in the user's own cart."""
    item_id = request.data.get('item_id')
    raw_quantity = request.data.get('quantity')
    if not item_id or raw_quantity is None:
        return Response({'error': 'Item ID and quantity are required'}, status=400)
    quantity = _parse_quantity(raw_quantity)
    if quantity is None:
        return Response({'error': 'Quantity must be a whole number of at least 1'}, status=400)
    try:
        item = CartItem.objects.get(id=item_id, cart__user=request.user)
    except (CartItem.DoesNotExist, ValueError, TypeError):
        return Response({'error': 'Cart item not found'}, status=404)

    item.quantity = quantity
    item.save(update_fields=['quantity'])
    return _cart_response(request, item.cart, 'Cart updated')


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def remove_from_cart(request):
    """{item_id}: remove one item from the user's own cart."""
    item_id = request.data.get('item_id')
    if not item_id:
        return Response({'error': 'item_id is required'}, status=400)
    try:
        deleted, _ = CartItem.objects.filter(id=item_id, cart__user=request.user).delete()
    except (ValueError, TypeError):
        deleted = 0
    if not deleted:
        return Response({'error': 'Cart item not found'}, status=404)
    return _cart_response(request, _get_cart(request.user), 'Item removed from cart')


# ---------------------------------------------------------------- Profile

@api_view(['GET', 'PUT', 'PATCH'])
@permission_classes([IsAuthenticated])
def profile_view(request):
    """GET: the user's profile. PUT/PATCH {name?, phone?, address?}: update it."""
    profile, _ = UserProfile.objects.get_or_create(user=request.user)
    if request.method == 'GET':
        return Response(UserProfileSerializer(profile).data)
    serializer = UserProfileSerializer(profile, data=request.data, partial=True)
    serializer.is_valid(raise_exception=True)
    serializer.save()
    return Response(serializer.data)


# ---------------------------------------------------------------- Orders

PAYMENT_METHODS = set(Order.PaymentMethod.values)  # COD, ONLINE


@api_view(['POST'])
@permission_classes([IsAuthenticated])
def create_order(request):
    """
    {name, phone, address, payment_method: COD | ONLINE}: turn the user's cart into an order,
    empty the cart and remember the delivery details on the user's profile.
    """
    data = request.data
    name = str(data.get('name') or '').strip()
    address = str(data.get('address') or '').strip()
    phone = str(data.get('phone') or '').strip()
    payment_method = str(data.get('payment_method') or 'COD').strip().upper()

    if not name:
        return Response({'error': 'Full name is required'}, status=400)
    if not phone.isdigit() or len(phone) < 10 or len(phone) > 15:
        return Response({'error': 'Invalid phone number'}, status=400)
    if not address:
        return Response({'error': 'Address is required'}, status=400)
    if payment_method not in PAYMENT_METHODS:
        return Response({'error': 'Payment method must be COD or ONLINE'}, status=400)

    with transaction.atomic():
        cart, _ = Cart.objects.select_for_update().get_or_create(user=request.user)
        items = list(cart.items.select_related('product'))
        if not items:
            return Response({'error': 'Cart is empty'}, status=400)

        order = Order.objects.create(
            user=request.user,
            full_name=name[:150],
            phone=phone,
            address=address,
            payment_method=payment_method,
        )
        OrderItem.objects.bulk_create([
            OrderItem(
                order=order,
                product=item.product,
                product_name=item.product.name,
                quantity=item.quantity,
                price=item.product.price,
            )
            for item in items
        ])
        order.update_total()

        # Clear the cart
        cart.items.all().delete()

        # Remember delivery details on the user's profile for next checkout
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        profile.phone = phone
        profile.address = address
        profile.save(update_fields=['phone', 'address'])
        if name and request.user.first_name != name:
            request.user.first_name = name[:150]
            request.user.save(update_fields=['first_name'])

    return Response(
        {
            'message': 'Order created successfully',
            'order_id': order.id,
            'total_amount': str(order.total_amount),
            'payment_method': order.payment_method,
            'status': order.status,
        },
        status=201,
    )
