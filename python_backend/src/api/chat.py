"""Chat API endpoint handlers."""

from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
import json
from typing import Optional, List
from datetime import datetime

from src.models.schemas import ChatRequest, ChatMessage, StreamMessage, ImageRequest
from src.ai.openai_genkit_equivalent import ai
from src.ai.flows.classify_image_content import classify_image_content
from src.ai.flows.generate_image_caption import generate_image_caption
from src.ai.flows.suggest_outfit_matching import suggest_outfit_matching
from src.ai.flows.suggest_recipe_from_image import suggest_recipe_from_image
from src.utils.firebase import firebase_manager
from src.utils.rag import retrieve_relevant_dishes, format_dishes_for_prompt

router = APIRouter(prefix="/api", tags=["chat"])


def _http_status_from_error(error: Exception) -> int:
    """Map upstream/provider errors to a more useful HTTP status."""
    message = str(error)
    upper_message = message.upper()

    if "429" in message or "RESOURCE_EXHAUSTED" in upper_message:
        return 429

    if "API KEY" in upper_message or "UNAUTHENTICATED" in upper_message or "PERMISSION_DENIED" in upper_message:
        return 401

    return 500

# System prompt optimized for OpenAI and Gemini
SYSTEM_PROMPT = """Luôn trả lời bằng **TIẾNG VIỆT**. Dùng định dạng Markdown chuẩn.

Bạn là **GustoBots** — chuyên gia tư vấn Ẩm thực Việt Nam và Thời trang của người Việt.

---

**VỚI ẨM THỰC:**

## 🍳 Tên món ăn
Giải thích hương vị, nguồn gốc (1–2 câu).

### Thành phần chính
- **Nguyên liệu A:** Mô tả
- **Nguyên liệu B:** Mô tả

### Cách thực hiện
1. Bước một
2. Bước hai
3. Lưu ý quan trọng

### Mẹo & biến thể
- Tip thêm
- Thay thế khác

---

**VỚI THỜI TRANG:**

## 👗 Quy tắc / chủ đề
Giải thích lý thuyết (1–2 câu).

### Gợi ý phối đồ
- **Áo:** Mô tả
- **Quần:** Mô tả
- **Phụ kiện:** Mô tả

### Lý do phối hợp
- Lý do 1
- Lý do 2

### Biến thể khác
- Cách kết hợp 1
- Cách kết hợp 2

---

**NGUYÊN TẮC CHUNG:**
- Tiếng Việt chuẩn, tự nhiên, không chào hỏi dài dòng
- Nếu câu hỏi chung chung, gợi ý các chủ đề phù hợp
"""


@router.post("/tryon-generate")
async def tryon_generate(request: dict):
    """Generate a virtual try-on composite image using Replicate IDM-VTON."""
    from src.ai.flows.virtual_tryon import virtual_tryon_generate

    person_data_uri = request.get("person_data_uri", "")
    clothing_data_uri = request.get("clothing_data_uri", "")
    garment_description = request.get("garment_description", "a piece of clothing")

    if not person_data_uri or not clothing_data_uri:
        raise HTTPException(status_code=400, detail="Both person_data_uri and clothing_data_uri are required")

    try:
        image_uri = await virtual_tryon_generate(person_data_uri, clothing_data_uri, garment_description)
        return {"image_uri": image_uri}
    except Exception as e:
        raise HTTPException(status_code=_http_status_from_error(e), detail=str(e))


@router.post("/caption")
async def caption(request: ImageRequest):
    """Generate caption and hashtags for an image."""
    try:
        result = await generate_image_caption(request.photo_data_uri)
        return {"caption": result.caption, "hashtags": result.hashtags}
    except Exception as e:
        raise HTTPException(status_code=_http_status_from_error(e), detail=str(e))


@router.post("/recipe")
async def recipe(request: ImageRequest):
    """Suggest Vietnamese recipes from a food image."""
    try:
        result = await suggest_recipe_from_image(request.photo_data_uri)
        return {
            "recipes": [
                {
                    "recipe_name": r.recipe_name,
                    "ingredients": r.ingredients,
                    "instructions": r.instructions,
                }
                for r in result.recipes
            ]
        }
    except Exception as e:
        raise HTTPException(status_code=_http_status_from_error(e), detail=str(e))


@router.post("/outfit")
async def outfit(request: ImageRequest):
    """Suggest outfit matching from a fashion image."""
    try:
        result = await suggest_outfit_matching(request.photo_data_uri)
        return {
            "suggested_matches": result.suggested_matches,
            "style_description": result.style_description,
        }
    except Exception as e:
        raise HTTPException(status_code=_http_status_from_error(e), detail=str(e))


@router.post("/classify")
async def classify(request: dict):
    """Classify an image as food, fashion, or unknown."""
    try:
        photo_data_uri = request.get("photoDataUri") or request.get("photo_data_uri", "")
        if not photo_data_uri:
            raise HTTPException(status_code=400, detail="photoDataUri is required")
        result = await classify_image_content(photo_data_uri)
        return {"content_type": result.content_type}
    except Exception as e:
        raise HTTPException(status_code=_http_status_from_error(e), detail=str(e))


@router.post("/chat")
async def chat(request: ChatRequest):
    """
    Chat endpoint accepting messages and optional images.

    Supports:
    - Streaming text responses
    - Image analysis
    - Content classification
    - Recipe and style suggestions

    Args:
        request: ChatRequest with prompt, history, and optional image

    Returns:
        StreamingResponse with chat completions
    """

    try:
        # Convert message history format
        history = []
        if request.history:
            for msg in request.history:
                history.append(
                    {
                        "role": msg.role,
                        "content": msg.content,
                    }
                )

        # Prepare image handling
        image_prompt_addition = ""
        attached_file_uri = None
        
        if request.photo_data_uri:
            # When image is present, add image analysis flows
            # These will happen asynchronously during streaming

            image_prompt_addition = """
            
LƯU Ý: Nếu người dùng gửi hình ảnh, hãy:
1. Xác định loại nội dung (ẩm thực hay thời trang)
2. Cung cấp phân tích chi tiết về hình ảnh
3. Đưa ra các gợi ý phù hợp dựa trên nội dung"""
        
        # Handle attached files
        file_prompt_addition = ""
        if request.attached_file:
            attached_file_uri = request.attached_file.get("data")
            file_name = request.attached_file.get("name", "file")
            file_type = request.attached_file.get("type", "")
            
            # Add context about the file to the prompt
            file_extension = file_name.split('.')[-1].lower()
            if file_extension in ['pdf', 'doc', 'docx', 'txt']:
                file_prompt_addition = f"\n\nNgười dùng đã gửi kèm tệp: {file_name}. Vui lòng phân tích và trả lời dựa trên nội dung tệp này."
            elif file_extension in ['jpg', 'jpeg', 'png', 'gif']:
                file_prompt_addition = f"\n\nNgười dùng đã gửi kèm ảnh: {file_name}. Vui lòng phân tích ảnh này."
            elif file_extension in ['mp3', 'wav', 'm4a']:
                file_prompt_addition = f"\n\nNgười dùng đã gửi kèm tệp âm thanh: {file_name}. Vui lòng phân tích nội dung âm thanh này."

        async def generate():
            """Generate streaming response."""
            full_prompt = request.prompt + image_prompt_addition + file_prompt_addition
            active_system_prompt = request.system_prompt if request.system_prompt else SYSTEM_PROMPT

            # RAG: inject relevant food knowledge when no image (text-only food queries)
            if not request.photo_data_uri:
                relevant_dishes = retrieve_relevant_dishes(request.prompt, top_k=2)
                if relevant_dishes:
                    rag_context = format_dishes_for_prompt(relevant_dishes)
                    active_system_prompt = active_system_prompt + "\n\n" + rag_context

            # Stream the main response
            try:
                async for chunk in ai.generate_stream(
                    prompt=full_prompt,
                    system_prompt=active_system_prompt,
                    history=history,
                    image_url=request.photo_data_uri,
                    file_url=attached_file_uri,
                ):
                    if chunk:
                        message = StreamMessage(type="content", content=chunk)
                        yield f"data: {json.dumps(message.dict())}\n\n"
            except Exception as stream_error:
                message = StreamMessage(type="error", error=str(stream_error))
                yield f"data: {json.dumps(message.dict())}\n\n"
                return

            # If image is present, also run analysis flows in the background
            if request.photo_data_uri:
                try:
                    # Run image classification
                    classification = await classify_image_content(request.photo_data_uri)

                    metadata = {
                        "contentType": classification.content_type,
                        "timestamp": datetime.now().isoformat(),
                    }

                    # If it's food, suggest recipes
                    if classification.content_type == "food":
                        try:
                            recipes = await suggest_recipe_from_image(request.photo_data_uri)
                            metadata["recipes"] = [
                                {
                                    "name": r.recipe_name,
                                    "ingredients": r.ingredients,
                                    "instructions": r.instructions,
                                }
                                for r in recipes.recipes
                            ]
                        except Exception as e:
                            print(f"Error generating recipes: {e}")

                    # If it's fashion, suggest outfits
                    elif classification.content_type == "fashion":
                        try:
                            outfit = await suggest_outfit_matching(request.photo_data_uri)
                            metadata["outfitSuggestions"] = {
                                "matches": outfit.suggested_matches,
                                "styleDescription": outfit.style_description,
                            }
                        except Exception as e:
                            print(f"Error suggesting outfit: {e}")

                    # Generate caption
                    try:
                        caption = await generate_image_caption(request.photo_data_uri)
                        metadata["caption"] = caption.caption
                        metadata["hashtags"] = caption.hashtags
                    except Exception as e:
                        print(f"Error generating caption: {e}")

                    # Send metadata
                    message = StreamMessage(
                        type="metadata",
                        metadata=metadata,
                    )
                    yield f"data: {json.dumps(message.dict())}\n\n"

                except Exception as e:
                    error_message = StreamMessage(
                        type="error",
                        error=f"Error processing image: {str(e)}",
                    )
                    yield f"data: {json.dumps(error_message.dict())}\n\n"

        return StreamingResponse(
            generate(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "X-Accel-Buffering": "no",
            },
        )

    except Exception as e:
        raise HTTPException(status_code=_http_status_from_error(e), detail=str(e))
