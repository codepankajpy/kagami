#!/bin/bash

# Kill background processes on exit
trap "kill 0" EXIT

echo "Starting Model Server..."
cd model
./.venv/bin/python3 server.py &
cd ..

echo "Starting Backend Server..."
cd backend
npm install
npm start &
cd ..

echo "Starting Frontend Server..."
cd frontend
npm install
npm run dev &
wait
