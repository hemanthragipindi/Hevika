import pytest
import httpx
from decimal import Decimal
from unittest.mock import patch, AsyncMock, Mock
from app.integrations.sms.provider import MockSMSProvider # Unrelated to razorpay but good to know
from app.modules.payments.provider import RazorpayPaymentProvider, MockPaymentProvider
from app.core.exceptions import ValidationException

pytestmark = pytest.mark.asyncio

async def test_mock_payment_provider_create_order():
    provider = MockPaymentProvider()
    result = await provider.create_order(Decimal("100.50"), "receipt_123", {"note": "test"})
    assert "mock_order_" in result["order_id"]
    assert result["amount"] == Decimal("100.50")
    assert result["currency"] == "INR"

@patch("httpx.AsyncClient.post")
async def test_razorpay_provider_success(mock_post):
    mock_response = Mock()
    mock_response.status_code = 200
    mock_response.json.return_value = {"id": "order_real123"}
    mock_response.raise_for_status = Mock()
    mock_post.return_value = mock_response

    provider = RazorpayPaymentProvider("fake_key", "fake_secret")
    result = await provider.create_order(Decimal("100.50"), "receipt_123", {"note": "test"})
    
    assert result["order_id"] == "order_real123"
    assert result["amount"] == Decimal("100.50")
    assert result["currency"] == "INR"
    
    mock_post.assert_called_once()
    kwargs = mock_post.call_args.kwargs
    assert kwargs["json"]["amount"] == 10050 # Should be in paise
    assert kwargs["json"]["currency"] == "INR"
    assert kwargs["json"]["receipt"] == "receipt_123"
    assert kwargs["json"]["notes"] == {"note": "test"}

@patch("httpx.AsyncClient.post")
async def test_razorpay_provider_4xx_failure(mock_post):
    mock_response = Mock()
    mock_response.status_code = 400
    # Create an HTTPStatusError
    error = httpx.HTTPStatusError("Bad Request", request=Mock(), response=mock_response)
    mock_response.raise_for_status.side_effect = error
    mock_post.return_value = mock_response

    provider = RazorpayPaymentProvider("fake_key", "fake_secret")
    with pytest.raises(ValidationException) as exc:
        await provider.create_order(Decimal("100.50"), "receipt_123", {"note": "test"})
    
    assert "Payment provider error" in str(exc.value)

@patch("httpx.AsyncClient.post")
async def test_razorpay_provider_network_error(mock_post):
    mock_post.side_effect = httpx.RequestError("Network error", request=Mock())

    provider = RazorpayPaymentProvider("fake_key", "fake_secret")
    with pytest.raises(ValidationException) as exc:
        await provider.create_order(Decimal("100.50"), "receipt_123", {"note": "test"})
    
    assert "Payment provider network error" in str(exc.value)
