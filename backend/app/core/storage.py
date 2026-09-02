import abc
from typing import Dict, Any

class ObjectStorage(abc.ABC):
    @abc.abstractmethod
    def generate_presigned_put_url(self, storage_key: str, content_type: str, expires_in: int = 900) -> str:
        """Generate a presigned URL to share an object for HTTP PUT."""
        pass

    @abc.abstractmethod
    def generate_presigned_get_url(self, storage_key: str, expires_in: int = 3600) -> str:
        """Generate a presigned URL to share an object for HTTP GET."""
        pass

    @abc.abstractmethod
    def head_object(self, storage_key: str) -> Dict[str, Any]:
        """Retrieve metadata from an object without returning the object itself."""
        pass

    @abc.abstractmethod
    def delete_object(self, storage_key: str) -> None:
        """Delete an object."""
        pass
