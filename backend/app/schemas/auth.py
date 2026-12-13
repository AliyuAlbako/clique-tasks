
from pydantic import BaseModel, EmailStr, Field, model_validator


class RegisterRequest(BaseModel):
    full_name: str = Field(min_length=2, max_length=150)
    email: EmailStr | None = None
    username: str | None = Field(default=None, min_length=3, max_length=50)
    password: str = Field(min_length=8, max_length=72)

    @model_validator(mode="after")
    def validate_identity(self):
        if not self.email and not self.username:
            raise ValueError("Email or username is required")

        if self.username is not None:
            self.username = self.username.strip()

            if not self.username:
                raise ValueError("Username cannot be empty")

        return self


class LoginRequest(BaseModel):
    identifier: str = Field(min_length=1)
    password: str = Field(min_length=1)


class UserResponse(BaseModel):
    id: int
    full_name: str | None
    email: str | None
    username: str | None
    is_active: bool

    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
