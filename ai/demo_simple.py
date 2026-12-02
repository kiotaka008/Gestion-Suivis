import httpx

URL = "http://localhost:8000/api/ai/chat"
HEADERS = {
    "Content-Type": "application/json",
    "X-Internal-API-Key": "dev-local-key-change-me-1234567890"
}
PAYLOAD = {
    "messages": [
        {"role": "user", "content": "Quels sont les risques d'un projet de refonte de site web ?"}
    ]
}

print("=" * 60)
print("DÉMONSTRATION DU SERVICE IA — GESTION SUIVIS")
print("=" * 60)

print("\n[1] Vérification du service IA...")
try:
    health = httpx.get("http://localhost:8000/health", timeout=5)
    data = health.json()
    print(f"    ✅ Service opérationnel : {data['service']} v{data['version']}")
except Exception as e:
    print(f"    ❌ Le service IA ne répond pas : {e}")
    exit(1)

print("\n[2] Envoi de la question...")
print(f"    Question : {PAYLOAD['messages'][0]['content']}")

print("\n[3] Réponse de l'IA :\n")
print("-" * 60)

try:
    response = httpx.post(URL, json=PAYLOAD, headers=HEADERS, timeout=30.0)
    if response.status_code == 200:
        data = response.json()
        print(data["message"]["content"])
        print("-" * 60)
        print(f"\n✅ Réponse reçue (modèle : {data['model']})")
        if data.get("usage"):
            print(f"   Tokens utilisés : {data['usage']['total_tokens']}")
    else:
        print(f"❌ Erreur HTTP {response.status_code}")
        print(response.text)
except Exception as e:
    print(f"❌ Erreur : {e}")

print("\n" + "=" * 60)