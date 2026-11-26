@echo off
chcp 65001 >nul
title VibeStudent - local server
pushd "%~dp0"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" %*
popd
if errorlevel 1 pause