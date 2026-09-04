import boto3
from botocore.exceptions import ClientError
from app.core.config import settings
from app.core.storage import ObjectStorage
import logging

logger = logging.getLogger(__name__)

from botocore.config import Config

class S3Service(ObjectStorage):
    def __init__(self):
        self.bucket = settings.AWS_S3_BUCKET
        if not self.bucket:
            logger.warning("AWS_S3_BUCKET is not set. S3 operations will fail.")
            
        self.s3_client = boto3.client(
            's3',
            aws_access_key_id=settings.AWS_ACCESS_KEY_ID,
            aws_secret_access_key=settings.AWS_SECRET_ACCESS_KEY,
            region_name=settings.AWS_REGION,
            config=Config(s3={'addressing_style': 'virtual'}, signature_version='s3v4')
        )

    def generate_presigned_put_url(self, storage_key: str, content_type: str, expires_in: int = 900) -> str:
        """
        Generate a presigned URL to share an S3 object for HTTP PUT.
        """
        try:
            response = self.s3_client.generate_presigned_url(
                'put_object',
                Params={
                    'Bucket': self.bucket,
                    'Key': storage_key,
                    'ContentType': content_type
                },
                ExpiresIn=expires_in
            )
            return response
        except ClientError as e:
            logger.error(f"Failed to generate presigned URL: {e}")
            raise

    def generate_presigned_get_url(self, storage_key: str, expires_in: int = 3600) -> str:
        """
        Generate a presigned URL to share an S3 object for HTTP GET.
        """
        try:
            response = self.s3_client.generate_presigned_url(
                'get_object',
                Params={
                    'Bucket': self.bucket,
                    'Key': storage_key
                },
                ExpiresIn=expires_in
            )
            return response
        except ClientError as e:
            logger.error(f"Failed to generate presigned GET URL: {e}")
            raise

    def head_object(self, storage_key: str) -> dict:
        """
        Retrieve metadata from an object without returning the object itself.
        """
        try:
            response = self.s3_client.head_object(
                Bucket=self.bucket,
                Key=storage_key
            )
            return response
        except ClientError as e:
            logger.error(f"Failed to head object {storage_key}: {e}")
            raise

    def upload_fileobj(self, file_obj, storage_key: str, content_type: str) -> None:
        """
        Upload a file-like object directly to S3.
        """
        try:
            self.s3_client.upload_fileobj(
                file_obj,
                self.bucket,
                storage_key,
                ExtraArgs={'ContentType': content_type}
            )
        except ClientError as e:
            logger.error(f"Failed to upload object {storage_key}: {e}")
            raise

    def delete_object(self, storage_key: str) -> None:
        """
        Delete an object from S3.
        """
        try:
            self.s3_client.delete_object(
                Bucket=self.bucket,
                Key=storage_key
            )
        except ClientError as e:
            logger.error(f"Failed to delete object {storage_key}: {e}")
            raise

s3_service = S3Service()
