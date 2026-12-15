# DESHI AI Backend

A small Express API that keeps the Groq API key on the server.

## Deploy on Render

- Runtime: Node
- Build command: `npm install`
- Start command: `npm start`
- Choose the Free instance if available.

Add these environment variables in Render (do not commit secrets to GitHub):

- `GROQ_API_KEY` = your private Groq API key
- `GROQ_MODEL` = `openai/gpt-oss-20b`
- `FRONTEND_URL` = your exact public Netlify website URL, with no trailing slash

After deployment, test `https://YOUR-RENDER-SERVICE.onrender.com/api/health`.

## API

`POST /api/chat`

JSON body:
```json
{
  "mode": "chat",
  "message": "Hello",
  "history": []
}
```

Response:
```json
{ "reply": "Hello! How can I help?" }
```

The API applies basic rate limiting. This is an MVP, not a production-hardened service. Add authentication, stronger abuse prevention, privacy/legal pages, and usage controls before accepting public users or payments.
