from django.urls import path
from rest_framework_simplejwt.views import TokenRefreshView

from .views import (
    LoginView,
    PasswordResetConfirmView,
    PasswordResetRequestView,
    RegisterView,
    get_categories,
    get_product,
    get_products,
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
]
