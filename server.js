const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const rateLimit = require("express-rate-limit");
const path = require("path");
const jwt = require("jsonwebtoken");
const AdmZip = require("adm-zip");

const {
    S3Client,
    GetObjectCommand
} = require("@aws-sdk/client-s3");

const {
    swaggerUi,
    swaggerDocument
} = require("./swagger");


// =======================
// ENV
// =======================

dotenv.config();

const app = express();

const PORT =
    process.env.PORT || 5000;


// =======================
// JWT SECRET
// =======================

const JWT_SECRET =
    process.env.SESSION_SECRET ||
    process.env.JWT_SECRET;


if (!JWT_SECRET) {

    console.error(
        "SESSION_SECRET or JWT_SECRET is missing in .env"
    );

    process.exit(1);

}


// =======================
// MIDDLEWARE
// =======================

app.use(
    express.json()
);

app.use(
    express.urlencoded({
        extended: true
    })
);


// =======================
// PUBLIC FOLDER
// =======================

const publicFolder =
    path.join(
        __dirname,
        "frontend",
        "public"
    );


app.use(
    express.static(
        publicFolder
    )
);


// =======================
// LOGIN RATE LIMIT
// =======================

const loginLimiter =
    rateLimit({

        windowMs:
            15 * 60 * 1000,

        max:
            10,

        message: {

            success: false,

            message:
                "Too many login attempts. Please try again later."

        }

    });


// =======================
// MONGODB
// =======================

mongoose
    .connect(
        process.env.MONGODB_URI
    )

    .then(() => {

        console.log(
            "Admin MongoDB Connected Successfully"
        );

    })

    .catch((error) => {

        console.log(
            "MongoDB Error:",
            error.message
        );

    });


// =======================
// SUBMISSION SCHEMA
// =======================

const submissionSchema =
    new mongoose.Schema({

        studentName: {

            type: String,

            required: true,

            trim: true

        },

        branch: {

            type: String,

            default: "",

            trim: true

        },

        year: {

            type: String,

            default: "",

            trim: true

        },

        email: {

            type: String,

            required: true,

            trim: true

        },

        projectName: {

            type: String,

            required: true,

            trim: true

        },

        aiPrompt: {

            type: String,

            required: true,

            trim: true

        },

        fileUrl: {

            type: String,

            required: true

        },

        fileName: {

            type: String,

            required: true

        },

        liveUrl: {

            type: String,

            default: "",

            trim: true

        },

        submittedAt: {

            type: Date,

            default: Date.now

        }

    });


// =======================
// SUBMISSION MODEL
// =======================

const Submission =
    mongoose.model(
        "Submission",
        submissionSchema
    );


// =======================
// FEEDBACK SCHEMA
// =======================

const feedbackSchema =
    new mongoose.Schema({

        submissionId: {

            type:
                mongoose.Schema.Types.ObjectId,

            ref:
                "Submission",

            required: true

        },

        studentName: {

            type: String,

            default: "",

            trim: true

        },

        email: {

            type: String,

            default: "",

            trim: true

        },

        branch: {

            type: String,

            default: "",

            trim: true

        },

        year: {

            type: String,

            default: "",

            trim: true

        },

        rollNo: {

            type: String,

            default: "",

            trim: true

        },

        overallExperience: {

            type: Number,

            required: true,

            min: 1,

            max: 5

        },

        organisation: {

            type: Number,

            required: true,

            min: 1,

            max: 5

        },

        activities: {

            type: Number,

            required: true,

            min: 1,

            max: 5

        },

        likedMost: {

            type: String,

            required: true,

            trim: true

        },

        suggestions: {

            type: String,

            required: true,

            trim: true

        },

        submittedAt: {

            type: Date,

            default: Date.now

        }

    });


// =======================
// FEEDBACK MODEL
// =======================

const Feedback =
    mongoose.model(
        "Feedback",
        feedbackSchema
    );


// =======================
// FILEBASE
// =======================

const filebase =
    new S3Client({

        region:
            "auto",

        endpoint:
            "https://s3.filebase.io",

        credentials: {

            accessKeyId:
                process.env.FILEBASE_ACCESS_KEY,

            secretAccessKey:
                process.env.FILEBASE_SECRET_KEY

        }

    });


// =======================
// COOKIE PARSER
// =======================

function parseCookies(req) {

    const header =
        req.headers.cookie || "";

    const cookies = {};


    header
        .split(";")
        .forEach((part) => {

            const index =
                part.indexOf("=");


            if (index === -1) {

                return;

            }


            const key =
                part
                    .slice(
                        0,
                        index
                    )
                    .trim();


            const value =
                part
                    .slice(
                        index + 1
                    )
                    .trim();


            cookies[key] =
                decodeURIComponent(
                    value
                );

        });


    return cookies;

}


// =======================
// SET ADMIN COOKIE
// =======================

function setAdminCookie(
    res,
    token
) {

    res.setHeader(

        "Set-Cookie",

        `adminToken=${encodeURIComponent(token)}; HttpOnly; Path=/; SameSite=Lax; Max-Age=14400`

    );

}


// =======================
// CLEAR ADMIN COOKIE
// =======================

function clearAdminCookie(
    res
) {

    res.setHeader(

        "Set-Cookie",

        "adminToken=; HttpOnly; Path=/; SameSite=Lax; Max-Age=0"

    );

}


// =======================
// ADMIN AUTHENTICATION
// =======================

function requireAdmin(
    req,
    res,
    next
) {

    try {

        const cookies =
            parseCookies(req);


        const token =
            cookies.adminToken;


        if (!token) {

            return res
                .status(401)
                .json({

                    success: false,

                    message:
                        "Unauthorized"

                });

        }


        const decoded =
            jwt.verify(
                token,
                JWT_SECRET
            );


        if (
            decoded.admin !== true
        ) {

            throw new Error(
                "Invalid admin"
            );

        }


        req.admin =
            decoded;


        next();

    }

    catch (error) {

        return res
            .status(401)
            .json({

                success: false,

                message:
                    "Unauthorized"

            });

    }

}
// =======================
// LOGIN PAGE
// =======================

app.get(
    "/",
    (req, res) => {

        const cookies =
            parseCookies(req);

        const token =
            cookies.adminToken;


        if (token) {

            try {

                jwt.verify(
                    token,
                    JWT_SECRET
                );

                return res.redirect(
                    "/admin.html"
                );

            }

            catch (error) {

                clearAdminCookie(res);

            }

        }


        res.sendFile(
            path.join(
                publicFolder,
                "login.html"
            )
        );

    }
);


// =======================
// LOGIN API
// =======================

app.post(
    "/api/login",
    loginLimiter,
    (req, res) => {

        const {
            username,
            password
        } = req.body;


        if (
            !username ||
            !password
        ) {

            return res
                .status(400)
                .json({

                    success: false,

                    message:
                        "Username and password are required."

                });

        }


        const validUsername =
            username ===
            process.env.ADMIN_USERNAME;


        const validPassword =
            password ===
            process.env.ADMIN_PASSWORD;


        if (
            !validUsername ||
            !validPassword
        ) {

            return res
                .status(401)
                .json({

                    success: false,

                    message:
                        "Invalid username or password."

                });

        }


        const token =
            jwt.sign(

                {
                    admin: true
                },

                JWT_SECRET,

                {
                    expiresIn: "4h"
                }

            );


        setAdminCookie(
            res,
            token
        );


        res.json({

            success: true,

            message:
                "Login successful."

        });

    }
);


// =======================
// CHECK ADMIN LOGIN
// =======================

app.get(
    "/api/me",
    (req, res) => {

        try {

            const cookies =
                parseCookies(req);

            const token =
                cookies.adminToken;


            if (!token) {

                return res
                    .status(401)
                    .json({

                        loggedIn: false

                    });

            }


            jwt.verify(
                token,
                JWT_SECRET
            );


            res.json({

                loggedIn: true

            });

        }

        catch (error) {

            res
                .status(401)
                .json({

                    loggedIn: false

                });

        }

    }
);


// =======================
// LOGOUT
// =======================

app.post(
    "/api/logout",
    (req, res) => {

        clearAdminCookie(
            res
        );


        res.json({

            success: true

        });

    }
);


// =======================
// SUBMIT FEEDBACK
// =======================

app.post(
    "/api/feedback",
    async (req, res) => {

        try {

            const {
                submissionId,
                overallExperience,
                organisation,
                activities,
                likedMost,
                suggestions
            } = req.body;


            // =======================
            // CHECK SUBMISSION ID
            // =======================

            if (!submissionId) {

                return res
                    .status(400)
                    .json({

                        success: false,

                        message:
                            "Submission ID is required."

                    });

            }


            if (
                !mongoose.Types.ObjectId.isValid(
                    submissionId
                )
            ) {

                return res
                    .status(400)
                    .json({

                        success: false,

                        message:
                            "Invalid submission ID."

                    });

            }


            // =======================
            // FIND SUBMISSION
            // =======================

            const submission =
                await Submission.findById(
                    submissionId
                );


            if (!submission) {

                return res
                    .status(404)
                    .json({

                        success: false,

                        message:
                            "Submission not found."

                    });

            }


            // =======================
            // RATINGS
            // =======================

            const ratings = [

                Number(
                    overallExperience
                ),

                Number(
                    organisation
                ),

                Number(
                    activities
                )

            ];


            if (
                !ratings.every(
                    (rating) =>
                        Number.isInteger(
                            rating
                        ) &&
                        rating >= 1 &&
                        rating <= 5
                )
            ) {

                return res
                    .status(400)
                    .json({

                        success: false,

                        message:
                            "All ratings must be between 1 and 5."

                    });

            }


            // =======================
            // TEXT VALIDATION
            // =======================

            const likedText =
                String(
                    likedMost || ""
                ).trim();


            const suggestionText =
                String(
                    suggestions || ""
                ).trim();


            if (
                !likedText ||
                !suggestionText
            ) {

                return res
                    .status(400)
                    .json({

                        success: false,

                        message:
                            "Please complete all feedback fields."

                    });

            }


            // =======================
            // DUPLICATE CHECK
            // =======================

            const existingFeedback =
                await Feedback.findOne({

                    submissionId:
                        submission._id

                });


            if (existingFeedback) {

                return res
                    .status(409)
                    .json({

                        success: false,

                        message:
                            "Feedback has already been submitted for this submission."

                    });

            }


            // =======================
            // CREATE FEEDBACK
            // =======================

            const feedback =
                new Feedback({

                    submissionId:
                        submission._id,

                    studentName:
                        submission.studentName,

                    email:
                        submission.email,

                    branch:
                        submission.branch,

                    year:
                        submission.year,

                    rollNo:
                        submission.rollNo,

                    overallExperience:
                        ratings[0],

                    organisation:
                        ratings[1],

                    activities:
                        ratings[2],

                    likedMost:
                        likedText,

                    suggestions:
                        suggestionText

                });


            // =======================
            // SAVE FEEDBACK
            // =======================

            await feedback.save();


            console.log(
                "Feedback saved:",
                feedback._id.toString()
            );


            return res.json({

                success: true,

                message:
                    "Feedback submitted successfully.",

                feedbackId:
                    feedback._id

            });

        }

        catch (error) {

            console.error(
                "Feedback Save Error:",
                error.message
            );


            return res
                .status(500)
                .json({

                    success: false,

                    message:
                        "Unable to save feedback."

                });

        }

    }
);


// =======================
// GET ADMIN FEEDBACK
// =======================

app.get(
    "/api/admin/feedback",
    requireAdmin,
    async (req, res) => {

        try {

            const feedback =
                await Feedback
                    .find()
                    .sort({

                        submittedAt: -1

                    })
                    .lean();


            const total =
                feedback.length;


            let overallTotal = 0;

            let organisationTotal = 0;

            let activitiesTotal = 0;


            feedback.forEach(
                (item) => {

                    overallTotal +=
                        Number(
                            item.overallExperience
                        ) || 0;


                    organisationTotal +=
                        Number(
                            item.organisation
                        ) || 0;


                    activitiesTotal +=
                        Number(
                            item.activities
                        ) || 0;

                }
            );


            // =======================
            // AVERAGES
            // =======================

            const averages = {

                overall:

                    total

                        ? Number(
                            (
                                overallTotal /
                                total
                            ).toFixed(1)
                        )

                        : 0,


                organisation:

                    total

                        ? Number(
                            (
                                organisationTotal /
                                total
                            ).toFixed(1)
                        )

                        : 0,


                activities:

                    total

                        ? Number(
                            (
                                activitiesTotal /
                                total
                            ).toFixed(1)
                        )

                        : 0

            };


            // =======================
            // RESPONSE
            // =======================

            return res.json({

                success: true,

                totalFeedback:
                    total,

                averages,

                feedback

            });

        }

        catch (error) {

            console.error(
                "Admin Feedback Error:",
                error.message
            );


            return res
                .status(500)
                .json({

                    success: false,

                    message:
                        "Failed to load feedback."

                });

        }

    }
);


// =======================
// GET SUBMISSIONS
// =======================

app.get(
    "/api/submissions",
    requireAdmin,
    async (req, res) => {

        try {

            const submissions =
                await Submission
                    .find()
                    .sort({

                        submittedAt: -1

                    })
                    .lean();


            return res.json({

                success: true,

                submissions

            });

        }

        catch (error) {

            console.error(
                "Submission Error:",
                error.message
            );


            return res
                .status(500)
                .json({

                    success: false,

                    message:
                        "Failed to load submissions."

                });

        }

    }
);


// =======================
// SUBMISSION COUNT
// =======================

app.get(
    "/api/submissions/count",
    requireAdmin,
    async (req, res) => {

        try {

            const count =
                await Submission
                    .countDocuments();


            return res.json({

                success: true,

                count

            });

        }

        catch (error) {

            console.error(
                "Submission Count Error:",
                error.message
            );


            return res
                .status(500)
                .json({

                    success: false,

                    message:
                        "Failed to get submission count."

                });

        }

    }
);
// =======================
// SAFE FILE NAME
// =======================

function safeFilePart(
    value,
    fallback = "NA"
) {

    const cleaned =
        String(value || "")
            .trim()
            .replace(
                /[<>:"/\\|?*\x00-\x1F]/g,
                "_"
            )
            .replace(
                /\s+/g,
                "_"
            )
            .replace(
                /_+/g,
                "_"
            );

    return cleaned || fallback;

}


// =======================
// FILEBASE KEY
// =======================

function getFilebaseKey(
    fileUrl
) {

    try {

        if (!fileUrl) {
            return null;
        }

        const url =
            new URL(fileUrl);

        let pathname =
            decodeURIComponent(
                url.pathname
            );

        pathname =
            pathname.replace(
                /^\/+/,
                ""
            );

        console.log(
            "Filebase URL:",
            fileUrl
        );

        console.log(
            "Filebase Bucket:",
            process.env.FILEBASE_BUCKET
        );

        console.log(
            "Actual Filebase Key:",
            pathname
        );

        return pathname;

    }

    catch (error) {

        console.log(
            "Filebase Key Error:",
            error.message
        );

        return null;

    }

}


// =======================
// DOWNLOAD SUBMISSION
// =======================

app.get(
    "/api/download/:id",
    requireAdmin,
    async (req, res) => {

        try {

            const submission =
                await Submission.findById(
                    req.params.id
                );

            if (!submission) {

                return res
                    .status(404)
                    .send(
                        "Submission not found."
                    );

            }

            const key =
                getFilebaseKey(
                    submission.fileUrl
                );

            if (!key) {

                return res
                    .status(400)
                    .send(
                        "Invalid file URL."
                    );

            }

            const command =
                new GetObjectCommand({

                    Bucket:
                        process.env.FILEBASE_BUCKET,

                    Key:
                        key

                });

            const response =
                await filebase.send(
                    command
                );

            const studentName =
                safeFilePart(
                    submission.studentName,
                    "Student"
                );

            const branch =
                safeFilePart(
                    submission.branch,
                    "Branch"
                );

            const year =
                safeFilePart(
                    submission.year,
                    "Year"
                );

            const projectName =
                safeFilePart(
                    submission.projectName,
                    "Project"
                );

            const zipFileName =
                `${studentName}_${branch}_${year}_${projectName}.zip`;

            res.setHeader(
                "Content-Type",
                "application/zip"
            );

            res.setHeader(
                "Content-Disposition",
                `attachment; filename="${zipFileName}"`
            );

            if (
                response.ContentLength
            ) {

                res.setHeader(
                    "Content-Length",
                    response.ContentLength
                );

            }

            if (
                response.Body &&
                typeof response.Body.pipe ===
                "function"
            ) {

                response.Body.pipe(
                    res
                );

            }

            else {

                const chunks = [];

                for await (
                    const chunk
                    of response.Body
                ) {

                    chunks.push(chunk);

                }

                res.end(
                    Buffer.concat(
                        chunks
                    )
                );

            }

        }

        catch (error) {

            console.error(
                "Download Error:",
                error.message
            );

            if (!res.headersSent) {

                res
                    .status(500)
                    .send(
                        "Download failed: " +
                        error.message
                    );

            }

        }

    }
);


// =======================
// VIEW PROJECT CODE
// =======================

app.get(
    "/api/code/:id",
    requireAdmin,
    async (req, res) => {

        try {

            const submission =
                await Submission.findById(
                    req.params.id
                );

            if (!submission) {

                return res
                    .status(404)
                    .json({

                        success: false,

                        message:
                            "Submission not found."

                    });

            }

            const key =
                getFilebaseKey(
                    submission.fileUrl
                );

            if (!key) {

                return res
                    .status(400)
                    .json({

                        success: false,

                        message:
                            "Invalid file URL."

                    });

            }

            const command =
                new GetObjectCommand({

                    Bucket:
                        process.env.FILEBASE_BUCKET,

                    Key:
                        key

                });

            const response =
                await filebase.send(
                    command
                );

            const chunks = [];

            for await (
                const chunk
                of response.Body
            ) {

                chunks.push(chunk);

            }

            const zipBuffer =
                Buffer.concat(
                    chunks
                );

            const zip =
                new AdmZip(
                    zipBuffer
                );

            const entries =
                zip.getEntries();

            const files = [];

            for (
                const entry
                of entries
            ) {

                if (
                    entry.isDirectory
                ) {

                    continue;

                }

                const fileName =
                    entry.entryName;

                const lower =
                    fileName.toLowerCase();

                const allowed =
                    lower.endsWith(".html") ||
                    lower.endsWith(".css") ||
                    lower.endsWith(".js") ||
                    lower.endsWith(".json") ||
                    lower.endsWith(".py") ||
                    lower.endsWith(".java") ||
                    lower.endsWith(".c") ||
                    lower.endsWith(".cpp") ||
                    lower.endsWith(".h") ||
                    lower.endsWith(".txt") ||
                    lower.endsWith(".md");

                if (!allowed) {

                    continue;

                }

                const content =
                    entry
                        .getData()
                        .toString(
                            "utf8"
                        );

                files.push({

                    name:
                        fileName,

                    content:
                        content

                });

            }

            res.json({

                success: true,

                projectName:
                    submission.projectName,

                files

            });

        }

        catch (error) {

            console.error(
                "Code View Error:",
                error.message
            );

            res
                .status(500)
                .json({

                    success: false,

                    message:
                        "Unable to read project code."

                });

        }

    }
);


// =======================
// FEEDBACK PAGE
// =======================

app.get(
    "/feedback.html",
    (req, res) => {

        res.sendFile(
            path.join(
                publicFolder,
                "feedback.html"
            )
        );

    }
);


// =======================
// ADMIN FEEDBACK PAGE
// =======================

app.get(
    "/feedback-admin.html",
    requireAdmin,
    (req, res) => {

        res.sendFile(
            path.join(
                publicFolder,
                "feedback-admin.html"
            )
        );

    }
);


// =======================
// FEEDBACK DETAIL PAGE
// =======================

app.get(
    "/feedback-detail.html",
    requireAdmin,
    (req, res) => {

        res.sendFile(
            path.join(
                publicFolder,
                "feedback-detail.html"
            )
        );

    }
);


// =======================
// ADMIN PAGE
// =======================

app.get(
    "/admin.html",
    requireAdmin,
    (req, res) => {

        res.sendFile(
            path.join(
                publicFolder,
                "admin.html"
            )
        );

    }
);


// =======================
// SWAGGER
// =======================

app.use(
    "/api-docs",
    swaggerUi.serve,
    swaggerUi.setup(
        swaggerDocument
    )
);


// =======================
// 404 HANDLER
// =======================

app.use(
    (req, res) => {

        res
            .status(404)
            .send(
                "Page not found."
            );

    }
);


// =======================
// START SERVER
// =======================

app.listen(
    PORT,
    "0.0.0.0",
    () => {

        console.log(
            `Admin Panel running at http://127.0.0.1:${PORT}/`
        );

        console.log(
            `Public folder: ${publicFolder}`
        );

        console.log(
            `Feedback page: http://127.0.0.1:${PORT}/feedback.html`
        );

        console.log(
            `Admin Feedback: http://127.0.0.1:${PORT}/feedback-admin.html`
        );

        console.log(
            `Feedback Detail: http://127.0.0.1:${PORT}/feedback-detail.html`
        );

        console.log(
            `Swagger: http://127.0.0.1:${PORT}/api-docs`
        );

    }
);