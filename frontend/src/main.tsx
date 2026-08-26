import React from 'react'
import ReactDOM from 'react-dom/client'
import { RouterProvider } from 'react-router-dom'
import { router } from './app/router'
import './styles/globals.css'

import { emailService } from './services/email';

// Initialize core services
emailService.initialize();

ReactDOM.createRoot(document.getElementById('root')!).render(
  <RouterProvider router={router} />
)
