# TaskFlow web frontend

This is a browser-based frontend written with plain HTML, CSS, and JavaScript. It needs no Python packages or web server.

## Run it

Double-click `Open_TaskFlow_Web_App.bat`, or open `index.html` in a modern browser.

## Connect it to the existing Python project

Browsers cannot directly edit a local `tasks.csv` file for security reasons. Use the built-in **Import CSV** button to load the task list used by the CLI. When you have made changes in the web app, select **Export CSV** and replace the project's `tasks.csv` file with the downloaded file.

The CSV uses the existing project columns: Task ID, Task Name, Date, Time, Priority, Category, Status, and Repeat.

## Features

- Responsive task dashboard with pending, due-today, overdue, and completed counts
- Add, edit, complete, delete, search, and filter tasks
- Due today, upcoming, and completed views
- Automatic browser storage, plus CSV import and export
- In-app reminder pop-ups at the due time or a selected number of minutes before it
- Optional desktop notifications: choose **Enable desktop alerts** and allow the browser permission
- Reminder pop-ups dismiss automatically after 15 seconds (or can be dismissed immediately)
- Completed daily, weekly, and monthly tasks automatically receive their next due date
- No frameworks, build steps, or external dependencies

Keep the TaskFlow browser tab open for reminders to be checked. The in-app pop-up works when opening `index.html` directly; desktop notifications generally require a trusted origin such as `https://` or `http://localhost`.
