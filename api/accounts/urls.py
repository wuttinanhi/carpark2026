"""URL routes for authentication and user endpoints."""

from django.urls import path

from accounts.views import (
    AdminChangePasswordView,
    AdminUserListView,
    AdminUserUpdateView,
    ChangePasswordView,
    LoginView,
    RefreshView,
    RegisterView,
    UserDetailView,
    UserMeView,
)

urlpatterns = [
    path("auth/register/", RegisterView.as_view(), name="auth-register"),
    path("auth/login/", LoginView.as_view(), name="auth-login"),
    path("auth/refresh/", RefreshView.as_view(), name="auth-refresh"),
    path("auth/change-password/", ChangePasswordView.as_view(), name="auth-change-password"),
    path(
        "auth/admin/change-password/",
        AdminChangePasswordView.as_view(),
        name="auth-admin-change-password",
    ),
    path("users/me/", UserMeView.as_view(), name="user-me"),
    path("users/<int:user_id>/", UserDetailView.as_view(), name="user-detail"),
    path("admin/users/", AdminUserListView.as_view(), name="admin-user-list"),
    path("admin/users/<int:user_id>/", AdminUserUpdateView.as_view(), name="admin-user-update"),
]
