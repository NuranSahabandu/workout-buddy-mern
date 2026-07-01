import { useState } from 'react'
import { useAuthContext } from '../hooks/useAuthContext'

const Chatbot = () => {
    const { user } = useAuthContext()
    const [message, setMessage] = useState('')
    const [reply, setReply] = useState('')
    const [isLoading, setIsLoading] = useState(false)
    const [error, setError] = useState(null)

    const sendMessage = async () => {
        if (!message.trim()) return

        setIsLoading(true)
        setError(null)

        try {
            const response = await fetch(`${import.meta.env.VITE_API_URL}/api/chatbot`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${user.token}`
                },
                body: JSON.stringify({ message })
            })

            const data = await response.json()

            if (!response.ok) {
                throw new Error(data.message || 'Something went wrong')
            }

            setReply(data.reply)
        } catch (err) {
            setError(err.message)
        } finally {
            setIsLoading(false)
        }
    }

    return (
        <div className="chatbot">
            <h3>Ask FitBot</h3>

            <label>Message:</label>
            <input
                type="text"
                placeholder="Ask me anything about fitness..."
                onChange={(e) => setMessage(e.target.value)}
                value={message}
            />

            <button disabled={isLoading} onClick={sendMessage}>
                {isLoading ? 'Sending...' : 'Send'}
            </button>

            {error && <div className="error">{error}</div>}
            {reply && <div className="success">{reply}</div>}
        </div>
    )
}

export default Chatbot
