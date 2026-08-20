const swaggerUi = require("swagger-ui-express");

const swaggerDocument = {
  openapi: "3.0.0",

  info: {
    title: "Project Submission System API",
    version: "1.0.0",
    description:
      "API documentation for the Student Project Submission System"
  },

  servers: [
    {
      url: "http://localhost:5000",
      description: "Local Development Server"
    },
    {
      url: "https://project-submission-system-5tsj.onrender.com",
      description: "Production Server"
    }
  ],

  tags: [
    {
      name: "Authentication",
      description: "Admin authentication APIs"
    },
    {
      name: "Submissions",
      description: "Student project submission APIs"
    },
    {
      name: "Projects",
      description: "Project download and source-code APIs"
    },
    {
      name: "Feedback",
      description: "Student event feedback APIs"
    }
  ],

  components: {

    securitySchemes: {

      adminToken: {
        type: "apiKey",
        in: "cookie",
        name: "adminToken",
        description:
          "Admin authentication cookie created after successful login"
      }

    },

    schemas: {

      LoginRequest: {

        type: "object",

        required: [
          "username",
          "password"
        ],

        properties: {

          username: {
            type: "string",
            example: "Admin"
          },

          password: {
            type: "string",
            format: "password",
            example: "your-password"
          }

        }

      },


      LoginResponse: {

        type: "object",

        properties: {

          success: {
            type: "boolean",
            example: true
          },

          message: {
            type: "string",
            example: "Login successful."
          }

        }

      },


      Submission: {

        type: "object",

        properties: {

          _id: {
            type: "string",
            example:
              "66c123456789012345678901"
          },

          studentName: {
            type: "string",
            example: "Rahul Kumar"
          },

          branch: {
            type: "string",
            example: "AI/ML"
          },

          year: {
            type: "string",
            example: "3rd Year"
          },

          email: {
            type: "string",
            format: "email",
            example:
              "student@example.com"
          },

          projectName: {
            type: "string",
            example:
              "Smart Attendance System"
          },

          aiPrompt: {
            type: "string",
            example:
              "Build an AI based attendance system"
          },

          fileUrl: {
            type: "string",
            example:
              "https://s3.filebase.io/competition-projects/project.zip"
          },

          fileName: {
            type: "string",
            example:
              "project.zip"
          },

          submittedAt: {
            type: "string",
            format: "date-time"
          }

        }

      },


      SubmissionResponse: {

        type: "object",

        properties: {

          success: {
            type: "boolean",
            example: true
          },

          submissions: {

            type: "array",

            items: {
              $ref:
                "#/components/schemas/Submission"
            }

          }

        }

      },


      CountResponse: {

        type: "object",

        properties: {

          success: {
            type: "boolean",
            example: true
          },

          count: {
            type: "integer",
            example: 25
          }

        }

      },


      // ==========================================
      // FEEDBACK SCHEMA
      // ==========================================

      Feedback: {

        type: "object",

        properties: {

          _id: {
            type: "string",
            example:
              "66c123456789012345678999"
          },

          submissionId: {
            type: "string",
            example:
              "66c123456789012345678901"
          },

          studentName: {
            type: "string",
            example:
              "Rahul Kumar"
          },

          email: {
            type: "string",
            format: "email",
            example:
              "student@example.com"
          },

          branch: {
            type: "string",
            example:
              "AI/ML"
          },

          year: {
            type: "string",
            example:
              "3rd Year"
          },

          rollNo: {
            type: "string",
            example:
              "23001234"
          },

          overallExperience: {
            type: "integer",
            minimum: 1,
            maximum: 5,
            example: 5
          },

          organisation: {
            type: "integer",
            minimum: 1,
            maximum: 5,
            example: 4
          },

          activities: {
            type: "integer",
            minimum: 1,
            maximum: 5,
            example: 5
          },

          likedMost: {
            type: "string",
            example:
              "Project presentation and activities"
          },

          suggestions: {
            type: "string",
            example:
              "More time should be given for presentations."
          },

          submittedAt: {
            type: "string",
            format: "date-time"
          }

        }

      },


      FeedbackResponse: {

        type: "object",

        properties: {

          success: {
            type: "boolean",
            example: true
          },

          message: {
            type: "string",
            example:
              "Feedback submitted successfully."
          },

          feedback: {
            $ref:
              "#/components/schemas/Feedback"
          }

        }

      },


      AdminFeedbackResponse: {

        type: "object",

        properties: {

          success: {
            type: "boolean",
            example: true
          },

          totalFeedback: {
            type: "integer",
            example: 25
          },

          averages: {

            type: "object",

            properties: {

              overall: {
                type: "number",
                format: "float",
                example: 4.4
              },

              organisation: {
                type: "number",
                format: "float",
                example: 4.2
              },

              activities: {
                type: "number",
                format: "float",
                example: 4.5
              }

            }

          },

          feedback: {

            type: "array",

            items: {
              $ref:
                "#/components/schemas/Feedback"
            }

          }

        }

      },


      ErrorResponse: {

        type: "object",

        properties: {

          success: {
            type: "boolean",
            example: false
          },

          message: {
            type: "string",
            example: "Unauthorized"
          }

        }

      }

    }

  },

  paths: {
        // ==========================================
    // ADMIN LOGIN
    // ==========================================

    "/api/login": {

      post: {

        tags: [
          "Authentication"
        ],

        summary:
          "Admin Login",

        requestBody: {

          required: true,

          content: {

            "application/json": {

              schema: {
                $ref:
                  "#/components/schemas/LoginRequest"
              }

            }

          }

        },

        responses: {

          "200": {

            description:
              "Login successful",

            content: {

              "application/json": {

                schema: {
                  $ref:
                    "#/components/schemas/LoginResponse"
                }

              }

            }

          },

          "401": {

            description:
              "Invalid username or password",

            content: {

              "application/json": {

                schema: {
                  $ref:
                    "#/components/schemas/ErrorResponse"
                }

              }

            }

          }

        }

      }

    },


    // ==========================================
    // CHECK ADMIN SESSION
    // ==========================================

    "/api/me": {

      get: {

        tags: [
          "Authentication"
        ],

        summary:
          "Check Admin Session",

        security: [
          {
            adminToken: []
          }
        ],

        responses: {

          "200": {

            description:
              "Admin session is active"

          },

          "401": {

            description:
              "Unauthorized"

          }

        }

      }

    },


    // ==========================================
    // ADMIN LOGOUT
    // ==========================================

    "/api/logout": {

      post: {

        tags: [
          "Authentication"
        ],

        summary:
          "Admin Logout",

        security: [
          {
            adminToken: []
          }
        ],

        responses: {

          "200": {

            description:
              "Logout successful"

          },

          "401": {

            description:
              "Unauthorized"

          }

        }

      }

    },


    // ==========================================
    // GET ALL SUBMISSIONS
    // ==========================================

    "/api/submissions": {

      get: {

        tags: [
          "Submissions"
        ],

        summary:
          "Get All Student Submissions",

        security: [
          {
            adminToken: []
          }
        ],

        responses: {

          "200": {

            description:
              "Submissions retrieved successfully",

            content: {

              "application/json": {

                schema: {
                  $ref:
                    "#/components/schemas/SubmissionResponse"
                }

              }

            }

          },

          "401": {

            description:
              "Unauthorized"

          },

          "500": {

            description:
              "Failed to load submissions"

          }

        }

      }

    },


    // ==========================================
    // SUBMISSION COUNT
    // ==========================================

    "/api/submissions/count": {

      get: {

        tags: [
          "Submissions"
        ],

        summary:
          "Get Submission Count",

        security: [
          {
            adminToken: []
          }
        ],

        responses: {

          "200": {

            description:
              "Submission count",

            content: {

              "application/json": {

                schema: {
                  $ref:
                    "#/components/schemas/CountResponse"
                }

              }

            }

          },

          "401": {

            description:
              "Unauthorized"

          }

        }

      }

    },


    // ==========================================
    // SUBMISSION DETAILS
    // ==========================================

    "/api/submissions/{id}": {

      get: {

        tags: [
          "Submissions"
        ],

        summary:
          "Get Submission Details",

        security: [
          {
            adminToken: []
          }
        ],

        parameters: [

          {

            name: "id",

            in: "path",

            required: true,

            description:
              "MongoDB submission ID",

            schema: {
              type: "string"
            }

          }

        ],

        responses: {

          "200": {

            description:
              "Submission details",

            content: {

              "application/json": {

                schema: {
                  $ref:
                    "#/components/schemas/Submission"
                }

              }

            }

          },

          "401": {

            description:
              "Unauthorized"

          },

          "404": {

            description:
              "Submission not found"

          }

        }

      }

    },    // ==========================================
    // SUBMIT FEEDBACK
    // ==========================================

    "/api/feedback": {

      post: {

        tags: [
          "Feedback"
        ],

        summary:
          "Submit Student Event Feedback",

        description:
          "Submit feedback for a student event submission.",

        requestBody: {

          required: true,

          content: {

            "application/json": {

              schema: {

                $ref:
                  "#/components/schemas/Feedback"

              }

            }

          }

        },

        responses: {

          "200": {

            description:
              "Feedback submitted successfully",

            content: {

              "application/json": {

                schema: {

                  $ref:
                    "#/components/schemas/FeedbackResponse"

                }

              }

            }

          },

          "400": {

            description:
              "Invalid feedback data",

            content: {

              "application/json": {

                schema: {

                  $ref:
                    "#/components/schemas/ErrorResponse"

                }

              }

            }

          },

          "404": {

            description:
              "Submission not found"

          },

          "500": {

            description:
              "Failed to submit feedback"

          }

        }

      }

    },


    // ==========================================
    // ADMIN - GET ALL FEEDBACK
    // ==========================================

    "/api/admin/feedback": {

      get: {

        tags: [
          "Feedback"
        ],

        summary:
          "Get All Student Feedback",

        description:
          "Get all student feedback with total count and average ratings.",

        security: [
          {
            adminToken: []
          }
        ],

        responses: {

          "200": {

            description:
              "Feedback retrieved successfully",

            content: {

              "application/json": {

                schema: {

                  $ref:
                    "#/components/schemas/AdminFeedbackResponse"

                }

              }

            }

          },

          "401": {

            description:
              "Unauthorized",

            content: {

              "application/json": {

                schema: {

                  $ref:
                    "#/components/schemas/ErrorResponse"

                }

              }

            }

          },

          "500": {

            description:
              "Failed to load feedback"

          }

        }

      }

    }

  }

};


// ==========================================
// EXPORT
// ==========================================

module.exports = {

  swaggerUi,

  swaggerDocument

};