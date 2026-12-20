
HOW TO RUN PROJECT
JSON Server

A simple Express server that returns JSON responses and includes a 404 handler.

--Requirements
   Node.js (LTS version)
--How to run
  1.Open the project folder in a terminal.
  2.Install dependencies:
    npm install
    Start the server:
    node server.js
  3.Open your browser and go to http://localhost:3000.

  4.The terminal will show: Server running on http://localhost:3000

  5.To stop the server, press Ctrl+C.


Method	    Route	        Response
GET	      /	                Welcome message
GET	      /users	        Array of all users
GET	      /users/:id	    One user, or 404 if not found
GET	      /health	        Server status and uptime
any	      anything else	    404 JSON error

Method	    Route	       Response
POST      /users         201 new user, or 400 validation error
PUT       /users/:id     updated user, 400, or 404


example error response:

json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Invalid request body",
    "details": [
      { "field": "email", "message": "Email must be a valid email address" }
    ]
  }
}