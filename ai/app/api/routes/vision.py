from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form
from app.core.security import verify_internal_api_key
from app.utils.logger import get_logger
from app.config import get_settings
import httpx
import base64
import json

router = APIRouter(
    prefix="/api/ai",
    tags=["AI"],
    dependencies=[Depends(verify_internal_api_key)],
)

logger = get_logger("routes.vision")

@router.post("/analyze-image")
async def analyze_image(
    file: UploadFile = File(...),
    prompt: str = Form(None)
):
    """Analyse une image avec Google Gemini (Vision)."""
    try:
        contents = await file.read()
        
        if not file.filename.lower().endswith(('.png', '.jpg', '.jpeg', '.webp')):
            raise HTTPException(status_code=400, detail="Format non supporté. Utilisez PNG, JPG ou WEBP.")

        # Récupération de la clé (corrigée)
        settings = get_settings()
        gemini_key = settings.gemini_api_key
        
        if not gemini_key:
            return {
                "filename": file.filename,
                "analysis": "Clé GEMINI_API_KEY non configurée. Ajoutez-la dans votre .env.",
                "mode": "simulated"
            }

        # Préparation de l'image en base64
        image_base64 = base64.b64encode(contents).decode("utf-8")
        mime_type = file.content_type or "image/jpeg"
        
        # Construction du prompt
        user_question = prompt.strip() if prompt and prompt.strip() else "Décris cette image en détail. Que vois-tu ?"
        
        # Appel direct à l'API REST de Gemini (sans librairie)
        url = f"https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key={gemini_key}"
        
        payload = {
            "contents": [{
                "parts": [
                    {"text": user_question},
                    {
                        "inline_data": {
                            "mime_type": mime_type,
                            "data": image_base64
                        }
                    }
                ]
            }]
        }
        
        async with httpx.AsyncClient() as client:
            response = await client.post(url, json=payload, timeout=30.0)
            
            if response.status_code != 200:
                logger.error(f"Erreur Gemini : {response.text}")
                raise HTTPException(status_code=500, detail=f"Erreur Gemini : {response.text}")
            
            result = response.json()
            
            # Extraction de la réponse
            try:
                analysis = result["candidates"][0]["content"]["parts"][0]["text"]
            except (KeyError, IndexError):
                analysis = "Impossible d'analyser l'image."

        return {
            "filename": file.filename,
            "analysis": analysis,
            "mode": "gemini"
        }

    except Exception as e:
        logger.error(f"Erreur analyse image : {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erreur interne : {str(e)}")