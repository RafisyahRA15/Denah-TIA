import React from 'react'
import './admin-welcome.css'

export function AdminWelcome({ onContinue }: { onContinue: () => void }) {
  return <main className="admin-welcome" lang="en">
    <section className="welcome-panel">
      <h1>Admin portal</h1>
      <p>Continue to the classroom rolling settings.</p>
      <div className="welcome-actions">
        <button className="welcome-continue" onClick={onContinue}>Continue to settings</button>
        <a className="welcome-back" href="/">Go back</a>
      </div>
      <p className="welcome-caption">DENAH KELAS · 1 TIA</p>
    </section>
  </main>
}
