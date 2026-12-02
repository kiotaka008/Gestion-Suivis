import httpx

BASE_URL = "http://localhost:8080"

# 1. Connexion
print("=== 1. Connexion au backend ===")
login_response = httpx.post(
    f"{BASE_URL}/api/auth/login",
    json={
        "email": "rickael@company.com",
        "password": "password123",
        "organization": "demo-corp"
    },
    timeout=10.0
)
print(f"Statut : {login_response.status_code}")

if login_response.status_code != 200:
    print(f"Erreur : {login_response.text}")
    exit(1)

cookies = login_response.cookies
print(f"Cookie JWT obtenu : {'oui' if cookies else 'non'}")

# Récupérer le jeton CSRF (souvent dans un cookie XSRF-TOKEN)
csrf_token = cookies.get("XSRF-TOKEN")
print(f"Jeton CSRF : {'oui' if csrf_token else 'non'}")

# 2. Test /api/ai/health
print("\n=== 2. Test /api/ai/health (via le backend) ===")
health_response = httpx.get(f"{BASE_URL}/api/ai/health", cookies=cookies, timeout=10.0)
print(f"Statut : {health_response.status_code}")
print(f"Réponse : {health_response.text[:500]}")

# 3. Test /api/ai/chat
print("\n=== 3. Test /api/ai/chat (via le backend) ===")
headers = {"Content-Type": "application/json"}
if csrf_token:
    headers["X-XSRF-TOKEN"] = csrf_token

chat_response = httpx.post(
    f"{BASE_URL}/api/ai/chat",
    json={"messages": [{"role": "user", "content": "Quels sont les risques d'un projet ?"}]},
    cookies=cookies,
    headers=headers,
    timeout=60.0
)
print(f"Statut : {chat_response.status_code}")
print(f"Réponse : {chat_response.text[:1000]}")