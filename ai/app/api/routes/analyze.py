import json
import io
import docx
from pypdf import PdfReader
from fastapi import APIRouter, Depends, File, UploadFile, HTTPException, Form

from app.core.exceptions import LLMError
from app.core.security import verify_internal_api_key
from app.models.schemas import (
    AITaskType,
    AnalyzeRisksRequest,
    AnalyzeRisksResponse,
    RiskItem,
)
from app.services.llm_service import get_llm_service
from app.services.prompt_service import SYSTEM_PROMPTS, build_analyze_risks_prompt
from app.utils.logger import get_logger

router = APIRouter(
    prefix="/api/ai",
    tags=["AI"],
    dependencies=[Depends(verify_internal_api_key)],
)

logger = get_logger("routes.analyze")


@router.post(
    "/analyze-risks",
    response_model=AnalyzeRisksResponse,
    summary="Analyser les risques d'un projet",
    description="Identifie les risques d'un projet et propose des recommandations.",
)
async def analyze_risks(request: AnalyzeRisksRequest) -> AnalyzeRisksResponse:
    """Endpoint d'analyse de risques."""
    logger.info(f"Analyse demandée pour le projet : {request.project_name}")

    llm = get_llm_service()

    result = await llm.complete(
        system_prompt=SYSTEM_PROMPTS[AITaskType.ANALYZE_RISKS],
        messages=[
            {"role": "user", "content": build_analyze_risks_prompt(request)}
        ],
        response_format={"type": "json_object"},
    )

    try:
        parsed = json.loads(result["content"])
    except json.JSONDecodeError:
        logger.error("Réponse LLM non JSON pour analyze_risks")
        raise LLMError("Réponse invalide du LLM.")

    risks = [
        RiskItem(
            level=r.get("level", "medium"),
            title=r.get("title", ""),
            description=r.get("description", ""),
            recommendation=r.get("recommendation"),
        )
        for r in parsed.get("risks", [])
    ]

    return AnalyzeRisksResponse(
        overall_risk=parsed.get("overall_risk", "medium"),
        risks=risks,
        summary=parsed.get("summary", ""),
        usage=result["usage"],
        model=result["model"],
    )


@router.post(
    "/analyze-document",
    summary="Analyser un document (PDF, DOCX, TXT)",
    description="Extrait le texte d'un document et demande à l'IA d'en faire un résumé ou de répondre à une question.",
)
async def analyze_document(
    file: UploadFile = File(...),
    prompt: str = Form(None) # Nouveau paramètre optionnel
):
    """Endpoint pour uploader et analyser un document."""
    try:
        contents = await file.read()
        text = ""

        # Extraction du texte selon le format
        if file.filename.endswith(".pdf"):
            reader = PdfReader(io.BytesIO(contents))
            for page in reader.pages:
                text += (page.extract_text() or "") + "\n"
        elif file.filename.endswith(".docx"):
            doc = docx.Document(io.BytesIO(contents))
            for para in doc.paragraphs:
                text += para.text + "\n"
        elif file.filename.endswith(".txt"):
            text = contents.decode("utf-8")
        else:
            raise HTTPException(status_code=400, detail="Format non supporté. Utilisez PDF, DOCX ou TXT.")

        if not text.strip():
            raise HTTPException(status_code=400, detail="Impossible d'extraire du texte de ce document.")

        # Tronquer si trop long pour le LLM (environ 15k caractères)
        if len(text) > 15000:
            text = text[:15000] + "\n\n[...Document tronqué...]"

        # Choix de la consigne selon la présence d'un prompt utilisateur
        if prompt and prompt.strip():
            instruction = prompt.strip()
        else:
            instruction = "Fais un résumé clair et liste les points clés de ce document."

        # Appel à l'IA
        llm = get_llm_service()
        result = await llm.complete(
            system_prompt="Tu es un assistant spécialisé dans l'analyse de documents.",
            messages=[
                {"role": "user", "content": f"Voici le contenu du document :\n\n{text}\n\n---\n\nConsigne : {instruction}"}
            ],
        )

        return {
            "filename": file.filename,
            "summary": result["content"],
            "extract": text[:300] + "...",
        }

    except Exception as e:
        logger.error(f"Erreur lors de l'analyse du document : {str(e)}")
        raise HTTPException(status_code=500, detail="Erreur interne lors de l'analyse du document.")