from django.contrib import admin
from django.contrib.auth.admin import UserAdmin as BaseUserAdmin
from django.contrib.auth.models import User
from django.db.models import Count, Max, Sum

from .models import Cart, CartItem, Category, Order, OrderItem, Product, UserProfile


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name', 'slug')
    search_fields = ('name',)
    prepopulated_fields = {'slug': ('name',)}


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'category', 'price', 'created_at')
    list_filter = ('category', 'created_at')
    search_fields = ('name', 'description')


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    fields = ('product', 'product_name', 'quantity', 'price')


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'full_name', 'phone', 'payment_method', 'created_at', 'total_amount', 'status')
    list_filter = ('status', 'payment_method', 'created_at')
    list_editable = ('status',)
    search_fields = ('user__username', 'user__email', 'full_name', 'phone', 'address')
    fieldsets = (
        (None, {'fields': ('user', 'status', 'total_amount')}),
        ('Delivery', {'fields': ('full_name', 'phone', 'address')}),
        ('Payment', {'fields': ('payment_method',)}),
    )
    inlines = [OrderItemInline]

    def save_related(self, request, form, formsets, change):
        super().save_related(request, form, formsets, change)
        form.instance.update_total()


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ('user', 'item_count', 'total', 'created_at')
    search_fields = ('user__username', 'user__email')
    inlines = [CartItemInline]

    def get_queryset(self, request):
        return super().get_queryset(request).prefetch_related('items__product')


class UserProfileInline(admin.StackedInline):
    model = UserProfile
    can_delete = False
    verbose_name_plural = 'Profile'


class UserAdmin(BaseUserAdmin):
    """The normal user admin, plus the user's phone and address."""

    inlines = [UserProfileInline]



@admin.register(UserProfile)
class UserProfileAdmin(admin.ModelAdmin):
    """Customers who have placed at least one order, with their delivery details."""

    list_display = ('user', 'full_name', 'email', 'phone', 'address', 'order_count', 'total_spent', 'last_order')
    search_fields = ('user__username', 'user__email', 'user__first_name', 'phone', 'address')
    readonly_fields = ('user',)

    def get_queryset(self, request):
        return (
            super().get_queryset(request)
            .select_related('user')
            .filter(user__orders__isnull=False)
            .annotate(
                _order_count=Count('user__orders', distinct=True),
                _total_spent=Sum('user__orders__total_amount'),
                _last_order=Max('user__orders__created_at'),
            )
            .order_by('-_last_order')
        )

    @admin.display(description='Name', ordering='user__first_name')
    def full_name(self, obj):
        return obj.user.first_name or '-'

    @admin.display(description='Email', ordering='user__email')
    def email(self, obj):
        return obj.user.email or '-'

    @admin.display(description='Orders', ordering='_order_count')
    def order_count(self, obj):
        return obj._order_count

    @admin.display(description='Total spent', ordering='_total_spent')
    def total_spent(self, obj):
        return f'{obj._total_spent or 0:.2f}'

    @admin.display(description='Last order', ordering='_last_order')
    def last_order(self, obj):
        return obj._last_order

    def has_add_permission(self, request):
        # Rows appear here automatically once a user places an order
        return False


admin.site.unregister(User)
admin.site.register(User, UserAdmin)
