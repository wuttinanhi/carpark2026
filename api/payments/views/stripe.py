"""Stripe public key and webhook API views."""

import stripe
from django.utils.decorators import method_decorator
from django.views.decorators.csrf import csrf_exempt
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.request import Request
from rest_framework.response import Response
from rest_framework.views import APIView

from payments.services import get_public_key, handle_webhook


class StripePublicKeyView(APIView):
    """Return the configured Stripe publishable key for client checkout setup."""

    permission_classes = [AllowAny]

    def get(self, request: Request) -> Response:
        """Return the active Stripe publishable key."""
        return Response({"key": get_public_key()}, status=status.HTTP_200_OK)


@method_decorator(csrf_exempt, name="dispatch")
class StripeWebhookView(APIView):
    """Receive and verify Stripe webhook events without CSRF or JWT auth."""

    authentication_classes = []
    permission_classes = [AllowAny]

    def post(self, request: Request) -> Response:
        """Verify Stripe-Signature header and process payment_intent.succeeded events."""
        sig_header = request.headers.get("Stripe-Signature")
        try:
            result = handle_webhook(request.body, sig_header)
        except (ValueError, stripe.error.SignatureVerificationError) as exc:
            return Response({"error": str(exc)}, status=status.HTTP_400_BAD_REQUEST)

        return Response(result, status=status.HTTP_200_OK)
