"""Firebase utilities for user authentication and data storage."""

import firebase_admin
from firebase_admin import credentials, firestore, auth
from typing import Optional, Dict, Any
import os
from pathlib import Path
from dotenv import load_dotenv

# Load environment variables
BACKEND_ROOT = Path(__file__).resolve().parents[2]
load_dotenv(BACKEND_ROOT / ".env")

firebase_credentials_path = Path(os.getenv("FIREBASE_CREDENTIALS_PATH", "./firebase-credentials.json"))
if not firebase_credentials_path.is_absolute():
    firebase_credentials_path = BACKEND_ROOT / firebase_credentials_path


class FirebaseManager:
    """Manager for Firebase operations."""

    _instance = None
    _db = None

    def __new__(cls):
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance

    def __init__(self):
        """Initialize Firebase if not already initialized."""
        if not firebase_admin._apps:
            try:
                creds = credentials.Certificate(firebase_credentials_path)
                firebase_admin.initialize_app(creds)
            except FileNotFoundError:
                print(
                    f"Firebase disabled: credentials file not found at "
                    f"{firebase_credentials_path}"
                )
            except Exception as e:
                print(f"Warning: Firebase initialization failed: {e}")
                print("Application will run without Firebase features")

    @property
    def db(self):
        """Get Firestore database instance."""
        if not self._db:
            try:
                self._db = firestore.client()
            except Exception as e:
                print(f"Warning: Could not access Firestore: {e}")
        return self._db

    async def save_user_interaction(
        self, user_id: str, interaction_data: Dict[str, Any]
    ) -> str:
        """
        Save user interaction to Firestore.

        Args:
            user_id: User ID
            interaction_data: Interaction data

        Returns:
            Document ID
        """
        try:
            if not self.db:
                return ""

            doc_ref = self.db.collection("users").document(user_id).collection("interactions")
            doc_ref.add(interaction_data)
            return doc_ref.id
        except Exception as e:
            print(f"Error saving interaction: {e}")
            return ""

    async def get_user_history(self, user_id: str) -> list:
        """
        Get user interaction history from Firestore.

        Args:
            user_id: User ID

        Returns:
            List of interactions
        """
        try:
            if not self.db:
                return []

            docs = (
                self.db.collection("users")
                .document(user_id)
                .collection("interactions")
                .order_by("createdAt", direction="DESCENDING")
                .limit(50)
                .stream()
            )

            return [doc.to_dict() for doc in docs]
        except Exception as e:
            print(f"Error retrieving history: {e}")
            return []


# Global instance
firebase_manager = FirebaseManager()
