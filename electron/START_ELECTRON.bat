@echo off
echo Starting Madhav Paridhan Desktop App...
echo.

REM Try local electron first
if exist "node_modules\.bin\electron.cmd" (
    echo Using local Electron...
    node_modules\.bin\electron.cmd .
) else (
    echo Local Electron not found, trying global...
    electron .
)
