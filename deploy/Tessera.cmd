@echo off
rem Portable launcher: keeps every piece of Tessera state inside this folder.
rem Double-click it instead of Tessera.exe, otherwise the profile lands in %APPDATA%\Tessera.
rem Layout: this file, with the extracted Tessera-win32-x64 folder next to it.
setlocal
if not defined TESSERA_USER_DATA set "TESSERA_USER_DATA=%~dp0profile"
if not defined TESSERA_GRAPH_PATH set "TESSERA_GRAPH_PATH=%~dp0data\graph.sqlite"
if not exist "%~dp0Tessera-win32-x64\Tessera.exe" echo Tessera.exe is missing: extract the whole Tessera-win32-x64 folder next to this file.
if not exist "%~dp0Tessera-win32-x64\Tessera.exe" exit /b 1
start "" "%~dp0Tessera-win32-x64\Tessera.exe"
