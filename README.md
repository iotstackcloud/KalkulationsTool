# KalkulationsTool

Kalkulationstool zur Angebotserstellung mit Material- und Arbeitszeitkalkulation, Deckungsbeitragsrechnung und Projektexport.

## Features

- **Preislisten-Import** - Excel-Dateien mit Artikeln und Rabatten importieren
- **Artikelstamm** - Zentrale Artikelverwaltung mit EK-Berechnung
- **Projektkalkulation** - Projekte mit Titeln und Positionen anlegen
- **Materialaufschlag & Deckungsbeitrag** - Automatische Berechnung von Materialaufschlag, internen Arbeitskosten und Deckungsbeitrag (absolut und prozentual)
- **Globaler Verrechnungssatz** - Interner Stundensatz zur DB-Berechnung (Einstellungen)
- **Export** - PDF- und Excel-Export der Kalkulation

## Tech Stack

| Bereich | Technologie |
|---------|-------------|
| Backend | Python, Flask, SQLite |
| Frontend | React, TypeScript, Vite, Tailwind CSS, shadcn/ui |
| State | TanStack React Query |

## Voraussetzungen

- Python 3.10+
- Node.js 18+

## Installation & Start

### Backend

```bash
cd backend
pip install -r requirements.txt
python app.py
```

Das Backend startet auf `http://localhost:5000`.

### Frontend

```bash
cd frontend
npm install
npm run dev
```

Das Frontend startet auf `http://localhost:5173` und verbindet sich automatisch mit dem Backend.

## Projektstruktur

```
backend/
  app.py                  # Flask-Anwendung
  config.py               # Konfiguration (DB-Pfad, Upload)
  database/
    schema.sql             # Datenbankschema
    db.py                  # DB-Verbindung & Migrationen
  routes/
    projects.py            # Projekt-API inkl. Summary
    settings.py            # Einstellungen-API (Verrechnungssatz)
    ...
  services/
    calculation.py         # Berechnungslogik (EK, VK, DB)
frontend/
  src/
    components/
      calculation/         # Kalkulations-Ansicht
      settings/            # Einstellungen-Seite
      ...
    hooks/                 # React Query Hooks
    lib/                   # API-Client, Berechnungen, Formatierung
    types/                 # TypeScript-Typen
```

## API-Endpunkte (Auszug)

| Methode | Pfad | Beschreibung |
|---------|------|-------------|
| GET | `/api/projects` | Alle Projekte |
| GET | `/api/projects/:id/summary` | Projektübersicht inkl. Deckungsbeitrag |
| GET | `/api/settings` | Alle Einstellungen |
| PUT | `/api/settings/:key` | Einstellung aktualisieren |

## Formeln

- **Materialaufschlag** = (VK_Material - EK) x Anzahl, wobei VK_Material = EK x (1 + Aufschlag)
- **Interne Arbeitskosten** = (Gesamt-Minuten / 60) x Interner Verrechnungssatz
- **Deckungsbeitrag** = VK Gesamt - EK Gesamt - Interne Arbeitskosten
- **Deckungsbeitrag %** = Deckungsbeitrag / VK Gesamt x 100
