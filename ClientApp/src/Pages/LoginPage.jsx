import { useState } from 'react'
import { apiFetch, setAccessToken } from '../Services/api'

export default function LoginPage({ onLogin }) {
    const [email, setEmail] = useState('')
    const [password, setPassword] = useState('')
    const [registerMode, setRegisterMode] = useState(false)
    const [loading, setLoading] = useState(false)
    const [error, setError] = useState('')
    const [message, setMessage] = useState('')

    async function handleSubmit(event) {
        event.preventDefault()
        setLoading(true)
        setError('')
        setMessage('')

        try {
            const endpoint = registerMode ? '/api/auth/register' : '/api/auth/login'

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password })
            })

            if (!response.ok)
                throw new Error(await response.text() || `Authentication failed: HTTP ${response.status}`)

            if (registerMode) {
                setRegisterMode(false)
                setPassword('')
                setMessage('Registration successful. You can now log in.')
                return
            }

            const tokens = await response.json()
            setAccessToken(tokens.accessToken)

            const userResponse = await apiFetch('/api/auth/me')

            if (!userResponse.ok)
                throw new Error('Failed to retrieve user information.')

            const user = await userResponse.json()
            onLogin(user)

        } catch (error) {
            setAccessToken(null)
            setError(error.message)
        } finally {
            setLoading(false)
        }
    }

    function changeMode() {
        setRegisterMode(!registerMode)
        setError('')
        setMessage('')
        setPassword('')
    }

    return (
        <section className="login-panel">
            <h2>{registerMode ? 'Register' : 'Login'}</h2>

            <form onSubmit={handleSubmit}>
                <label htmlFor="email">Email</label>
                <input id="email" type="email" value={email} required
                    autoComplete="email" onChange={e => setEmail(e.target.value)} />

                <label htmlFor="password">Password</label>
                <input id="password" type="password" value={password} required
                    autoComplete={registerMode ? 'new-password' : 'current-password'}
                    onChange={e => setPassword(e.target.value)} />

                {registerMode && (
                    <p className="chart-note">
                        Minimum 8 characters, including uppercase, lowercase and a number.
                    </p>
                )}

                {error && <p className="error-message">{error}</p>}
                {message && <p className="success-message">{message}</p>}

                <button type="submit" disabled={loading}>
                    {loading ? 'Please wait...' : registerMode ? 'Register' : 'Login'}
                </button>

                <button type="button" disabled={loading} onClick={changeMode}>
                    {registerMode ? 'Back to login' : 'Create account'}
                </button>
            </form>
        </section>
    )
}