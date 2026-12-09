from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    LoginView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
    add_to_cart,
    create_order,
    get_cart,
    get_categories,
    get_product,
    get_products,
    profile_view,
    remove_from_cart,
    update_cart_quantity,
)

urlpatterns = [
    path('register/', RegisterView.as_view(), name='register'),
    path('token/reset/', PasswordResetRequestView.as_view(), name='token_reset'),
    path('token/reset/confirm/', PasswordResetConfirmView.as_view(), name='token_reset_confirm'),
    path('token/', LoginView.as_view(), name='token_obtain_pair'),
    path('token/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('products/', get_products, name='product_list'),
    path('products/<int:pk>/', get_product, name='product_detail'),
    path('categories/', get_categories, name='category_list'),
    path('cart/', get_cart, name='cart'),
    path('cart/add/', add_to_cart, name='cart_add'),
    path('cart/update/', update_cart_quantity, name='cart_update'),
    path('cart/remove/', remove_from_cart, name='cart_remove'),
    path('orders/create/', create_order, name='order_create'),
    path('profile/', profile_view, name='profile'),
]
