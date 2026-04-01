import React, { useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../App.jsx'
import axios from 'axios'
import { API } from '../App.jsx'

const AuthCallback = () => {
  const navigate = useNavigate()
  const { setUserFromToken } = useAuth()

  useEffect(() => {
    const hash   = window.location.hash
    const params = new URLSearchParams(hash.replace('#', '?'))
    const token  = params.get('access_token')

    if (token) {
      // Token is set via cookie by backend; just fetch user
      axios.get(`${API}/auth/me`)
        .then(r => { setUserFromToken(r.data); navigate('/') })
        .catch(() => navigate('/login'))
    } else {
      navigate('/login')
    }
  }, [])

  return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="animate-spin h-8 w-8 border-2 border-primary border-t-transparent rounded-full" />
    </div>
  )
}

export default AuthCallback
