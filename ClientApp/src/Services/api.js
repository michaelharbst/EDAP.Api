let accessToken = null

const analysisCache = new Map()

export function clearAnalysisCache(projectId = null) {
    if (projectId === null) {
        analysisCache.clear()
        return
    }

    analysisCache.delete(`/api/analytics/${projectId}/conformance`)
}

export function setAccessToken(token) {
    if (accessToken !== token)
        clearAnalysisCache()

    accessToken = token
}

export async function apiFetch(url, options = {}) {
    const headers = new Headers(options.headers)
    const requestToken = accessToken

    if (requestToken)
        headers.set('Authorization', `Bearer ${requestToken}`)

    const response = await fetch(url, { ...options, headers })

    if (response.status === 401 && requestToken && accessToken === requestToken) {
        setAccessToken(null)
        window.dispatchEvent(new Event('session-expired'))
    }

    return response
}

export async function fetchAnalysis(url) {
    if (!analysisCache.has(url)) {
        const request = apiFetch(url).then(response => {
            if (!response.ok)
                throw new Error(`Analysis failed: HTTP ${response.status}`)

            return response.json()
        })

        analysisCache.set(url, request)

        request.catch(() => {
            if (analysisCache.get(url) === request)
                analysisCache.delete(url)
        })
    }

    return analysisCache.get(url)
}