"""Pydantic schemas for request/response validation."""

from pydantic import BaseModel, Field
from typing import Optional, List, Dict, Any


class ChatMessage(BaseModel):
    """Represents a chat message."""

    role: str = Field(..., description="Role: 'user' or 'model'")
    content: str = Field(..., description="Message content")


class ChatRequest(BaseModel):
    """Request to chat endpoint."""

    prompt: str = Field(..., description="User's prompt/question")
    history: Optional[List[ChatMessage]] = Field(
        default=None, description="Conversation history"
    )
    photo_data_uri: Optional[str] = Field(
        default=None, description="Image as data URI (base64)"
    )
    attached_file: Optional[Dict[str, str]] = Field(
        default=None, description="Attached file with 'name', 'data', and 'type' keys"
    )
    system_prompt: Optional[str] = Field(
        default=None, description="Override system prompt"
    )


class ImageRequest(BaseModel):
    """Request with only an image."""
    photo_data_uri: str = Field(..., description="Image as data URI (base64)")


class ClassifyImageContentOutput(BaseModel):
    """Output from image classification flow."""

    content_type: str = Field(
        ..., description="Type of content: 'food', 'fashion', or 'unknown'"
    )


class GenerateImageCaptionOutput(BaseModel):
    """Output from image caption generation."""

    caption: str = Field(..., description="Generated caption in Vietnamese")
    hashtags: str = Field(..., description="Suggested hashtags")


class SuggestOutfitMatchingOutput(BaseModel):
    """Output from outfit matching suggestion."""

    suggested_matches: List[str] = Field(..., description="List of suggested items")
    style_description: str = Field(..., description="Style description")


class Recipe(BaseModel):
    """Recipe details."""

    recipe_name: str = Field(..., description="Name of the recipe")
    ingredients: List[str] = Field(..., description="List of ingredients")
    instructions: str = Field(..., description="Cooking instructions")


class SuggestRecipeFromImageOutput(BaseModel):
    """Output from recipe suggestion flow."""

    recipes: List[Recipe] = Field(..., description="List of suggested recipes")


class TransformImageStyleOutput(BaseModel):
    """Output from image style transformation."""

    transformed_photo_data_uri: str = Field(..., description="Transformed image as data URI")


class StreamMessage(BaseModel):
    """Message for streaming responses."""

    type: str = Field(..., description="Type: 'content', 'metadata', or 'error'")
    content: Optional[str] = Field(default=None, description="Message content")
    metadata: Optional[Dict[str, Any]] = Field(default=None, description="Additional metadata")
    error: Optional[str] = Field(default=None, description="Error message if type is 'error'")
