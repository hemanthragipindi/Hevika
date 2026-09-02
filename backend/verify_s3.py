import boto3
import requests
import json
import uuid
import os
from dotenv import load_dotenv

load_dotenv(dotenv_path='.env')

bucket = os.environ.get('AWS_S3_BUCKET')
s3 = boto3.client(
    's3',
    aws_access_key_id=os.environ.get('AWS_ACCESS_KEY_ID'),
    aws_secret_access_key=os.environ.get('AWS_SECRET_ACCESS_KEY'),
    region_name=os.environ.get('AWS_REGION')
)

def check_bucket_security():
    results = {}
    try:
        # Check Public Access Block
        try:
            response = s3.get_public_access_block(Bucket=bucket)
            pab = response.get('PublicAccessBlockConfiguration', {})
            results['BlockPublicAcls'] = pab.get('BlockPublicAcls', False)
            results['BlockPublicPolicy'] = pab.get('BlockPublicPolicy', False)
            results['IgnorePublicAcls'] = pab.get('IgnorePublicAcls', False)
            results['RestrictPublicBuckets'] = pab.get('RestrictPublicBuckets', False)
        except Exception as e:
            results['PublicAccessBlock'] = f"Error: {e}"

        # Check Object Ownership
        try:
            response = s3.get_bucket_ownership_controls(Bucket=bucket)
            rules = response.get('OwnershipControls', {}).get('Rules', [])
            results['ObjectOwnership'] = rules[0]['ObjectOwnership'] if rules else 'Not Set'
        except Exception as e:
            results['ObjectOwnership'] = f"Error: {e}"
            
        # Check Encryption
        try:
            response = s3.get_bucket_encryption(Bucket=bucket)
            rules = response.get('ServerSideEncryptionConfiguration', {}).get('Rules', [])
            results['Encryption'] = rules[0]['ApplyServerSideEncryptionByDefault']['SSEAlgorithm'] if rules else 'Not Set'
        except Exception as e:
            results['Encryption'] = f"Error: {e}"
            
        # Check Versioning
        try:
            response = s3.get_bucket_versioning(Bucket=bucket)
            results['Versioning'] = response.get('Status', 'Not Enabled')
        except Exception as e:
            results['Versioning'] = f"Error: {e}"

        print("--- Bucket Security Configuration ---")
        for k, v in results.items():
            print(f"{k}: {v}")
            
    except Exception as e:
        print(f"Could not check bucket security: {e}")

def check_presigned_upload_download():
    try:
        test_key = f"test-upload-{uuid.uuid4()}.txt"
        test_content = b"Hello from verification script"

        # 1. Presigned PUT
        put_url = s3.generate_presigned_url(
            'put_object',
            Params={'Bucket': bucket, 'Key': test_key, 'ContentType': 'text/plain'},
            ExpiresIn=300
        )
        print(f"Generated PUT URL: {put_url[:80]}...")
        
        # Test PUT
        r_put = requests.put(put_url, data=test_content, headers={'Content-Type': 'text/plain'})
        print(f"PUT response status: {r_put.status_code}")
        
        # 2. Presigned GET
        get_url = s3.generate_presigned_url(
            'get_object',
            Params={'Bucket': bucket, 'Key': test_key},
            ExpiresIn=300
        )
        print(f"Generated GET URL: {get_url[:80]}...")
        
        # Test GET
        r_get = requests.get(get_url)
        print(f"GET response status: {r_get.status_code}")
        if r_get.status_code == 200:
            print(f"GET content: {r_get.text}")
            
        # 3. Clean up
        s3.delete_object(Bucket=bucket, Key=test_key)
        print("Cleaned up test file.")
        return r_put.status_code == 200 and r_get.status_code == 200
        
    except Exception as e:
        print(f"Error in presigned test: {e}")
        return False

if __name__ == '__main__':
    print(f"Verifying bucket: {bucket}")
    check_bucket_security()
    upload_download = check_presigned_upload_download()
    print(f"Upload/Download works: {upload_download}")
