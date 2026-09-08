import pytest
import httpx
from unittest.mock import patch, AsyncMock
from app.integrations.sms.provider import MSG91SMSProvider, MockSMSProvider, get_sms_provider

pytestmark = pytest.mark.asyncio

async def test_mock_sms_provider():
    provider = MockSMSProvider()
    result = await provider.send_otp_sms("919999999999", "123456")
    assert result is True

@patch("httpx.AsyncClient.post")
async def test_msg91_provider_success(mock_post):
    # Mock a successful MSG91 response
    mock_response = AsyncMock()
    mock_response.status_code = 200
    mock_response.json.return_value = {"type": "success"}
    mock_post.return_value = mock_response

    provider = MSG91SMSProvider("fake_key", "fake_template")
    result = await provider.send_otp_sms("919999999999", "123456")
    
    assert result is True
    mock_post.assert_called_once()
    kwargs = mock_post.call_args.kwargs
    assert kwargs["headers"]["authkey"] == "fake_key"
    assert kwargs["json"]["otp"] == "123456"

@patch("httpx.AsyncClient.post")
async def test_msg91_provider_4xx_failure(mock_post):
    # Mock a 400 Bad Request
    mock_response = AsyncMock()
    mock_response.status_code = 400
    mock_post.return_value = mock_response

    provider = MSG91SMSProvider("fake_key", "fake_template")
    result = await provider.send_otp_sms("919999999999", "123456")
    
    assert result is False
    mock_post.assert_called_once()  # Should not retry on 4xx

@patch("httpx.AsyncClient.post")
async def test_msg91_provider_5xx_retry_failure(mock_post):
    # Mock a 500 Internal Server Error
    mock_response = AsyncMock()
    mock_response.status_code = 500
    mock_post.return_value = mock_response

    provider = MSG91SMSProvider("fake_key", "fake_template")
    result = await provider.send_otp_sms("919999999999", "123456")
    
    assert result is False
    assert mock_post.call_count == 2  # Should retry once on 5xx

@patch("httpx.AsyncClient.post")
async def test_msg91_provider_network_error(mock_post):
    # Mock a network error
    mock_post.side_effect = httpx.RequestError("Network error", request=AsyncMock())

    provider = MSG91SMSProvider("fake_key", "fake_template")
    result = await provider.send_otp_sms("919999999999", "123456")
    
    assert result is False
    assert mock_post.call_count == 2  # Should retry once on network error
