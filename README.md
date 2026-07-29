# Automatic Task Scheduler

A task-management project created by Team Novas during Industrial Training 2026. It includes a Python command-line scheduler and a modern browser-based frontend.

## Features

- Create, edit, complete, search, filter, and delete tasks
- Priority, category, date, and status tracking
- Due-today and overdue task views
- Daily, weekly, and monthly recurring tasks
- In-app reminders and optional desktop browser notifications
- CSV import/export, backup, restore, archive, and statistics
- Responsive HTML, CSS, and JavaScript interface with no build step

## Run the web app

The web frontend is the easiest way to use the project.

1. Open `Open_TaskFlow_Web_App.bat` on Windows, or open `index.html` in a modern browser.
2. Create tasks in the dashboard, or use **Import CSV** to load an existing `tasks.csv` file.
3. Use **Export CSV** to download the latest task list for the Python CLI.

Task data is saved in browser storage. Browsers cannot directly edit a local CSV file, so importing and exporting is used to exchange data with the CLI.

### Reminders

Keep the TaskFlow browser tab open. Choose a reminder interval from the sidebar; TaskFlow displays an in-app reminder before the task is due. Select **Enable desktop alerts** to request browser notifications. Desktop notifications typically require `https://` or `http://localhost`, while the in-app reminders work when `index.html` is opened directly.

## Run the Python CLI

Requirements: Python 3.10+ on Windows.

```bash
pip install -r requirements.txt
python main.py
```

The CLI reads and writes `tasks.csv` in the project folder.

## Project structure

```text
Automatic-Task-Scheduler/
├── index.html                    # Web application page
├── styles.css                    # Web application styles
├── app.js                        # Web application logic and reminders
├── Open_TaskFlow_Web_App.bat     # Windows web-app launcher
├── main.py                       # Python CLI entry point
├── user_input.py                 # CLI task creation and completion
├── task_manager.py               # CLI delete and restore operations
├── requirements.txt              # Python dependency list
└── README_WEB.md                 # Web app details
```

## Technology

- HTML, CSS, and JavaScript
- Python 3
- CSV file storage
- Tkinter is not required for the web app

## Team

**Project:** Automatic Task Scheduler  
**Team:** Novas  
**Industrial Training:** 2026

## License

This project is intended for educational use.
