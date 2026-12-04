from contextlib import asynccontextmanager
from typing import AsyncIterator

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app.api.routes import (
    analyze,
    chat,
    chat_stream,
    classify,
    conversations,
    extract,
    health,
    report,
    summarize,
    vision, # <-- AJOUT ICI
)
from app.config import get_settings
from app.core.error_handlers import register_error_handlers
from app.core.rate_limit import rate_limit_middleware
from app.utils.logger import setup_logger

logger = setup_logger("main")


@asynccontextmanager
async def lifespan(app: FastAPI) -> AsyncIterator[None]:
    settings = get_settings()
    logger.info(f"Démarrage du service IA en mode {settings.environment}")
    logger.info(f"Modèle LLM (Groq) : {settings.groq_model}")
    yield
    logger.info("Arrêt du service IA")


def create_app() -> FastAPI:
    settings = get_settings()

    app = FastAPI(
        title="AI Service — Gestion Suivis",
        description=(
            "Service IA interne. "
            "Ce service est appelé UNIQUEMENT par le backend principal. "
            "Il ne doit JAMAIS être exposé publiquement."
        ),
        version="0.1.0",
        docs_url="/docs" if not settings.is_production else None,
        redoc_url="/redoc" if not settings.is_production else None,
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.allowed_origins_list,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    @app.middleware("http")
    async def rate_limit_mw(request, call_next):
        try:
            await rate_limit_middleware(request)
        except HTTPException as exc:
            return JSONResponse(
                status_code=exc.status_code,
                content={"detail": exc.detail},
                headers=exc.headers,
            )
        return await call_next(request)

    register_error_handlers(app)

    app.include_router(health.router)
    app.include_router(chat.router)
    app.include_router(chat_stream.router)
    app.include_router(conversations.router)
    app.include_router(summarize.router)
    app.include_router(analyze.router)
    app.include_router(report.router)
    app.include_router(classify.router)
    app.include_router(extract.router)
    app.include_router(vision.router) # <-- AJOUT ICI

    return app


app = create_app()