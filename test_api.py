import urllib.request
import json
import sys

BASE_URL = "http://localhost:5000"

def test_health():
    print("Testing server connectivity and health check...")
    try:
        url = f"{BASE_URL}/health"
        req = urllib.request.Request(url, method="GET")
        with urllib.request.urlopen(req, timeout=5) as response:
            status = response.getcode()
            body = response.read().decode("utf-8")
            data = json.loads(body)
            print(f"Status Code: {status}")
            print(f"Response Payload: {data}")
            if status == 200 and data.get("success") == True:
                print("Health check: PASS\n")
                return True
            else:
                print("Health check: FAIL\n")
                return False
    except Exception as e:
        print(f"Connection Error: {e}")
        print("Please verify your backend server is started and running on port 5000.\n")
        return False

def main():
    print("=== Smart Clinic Queue System Connection Test ===")
    print(f"Backend URL: {BASE_URL}\n")
    
    health_ok = test_health()
    if not health_ok:
        sys.exit(1)
        
    print("Connection verification completed successfully.")

if __name__ == "__main__":
    main()
