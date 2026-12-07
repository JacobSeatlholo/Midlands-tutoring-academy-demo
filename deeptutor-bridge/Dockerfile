# DeepTutor bridge — wraps the DeepTutor CLI/SDK into a clean REST + SSE API.
# Runs alongside the DeepTutor container (which owns the model + RAG stack).
FROM python:3.11-slim

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY main.py .
ENV PORT=3783
EXPOSE 3783

# DEEPTUTOR_BIN must resolve inside the container — either install the
# deeptutor pip package here or share the DeepTutor container's binary via a
# volume / shared image. See README-INTEGRATION.md "Bridge hosting".
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "3783"]
