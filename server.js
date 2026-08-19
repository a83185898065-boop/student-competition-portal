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


// =======================
// ENV
// =======================

dotenv.config();

const app = express();

const PORT = process.env.PORT || 5000;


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

app.use(express.json());

app.use(
    express.urlencoded({
        extended: true
    })
);


// =======================
// PUBLIC FOLDER
// =======================

const publicFolder = path.join(
    __dirname,
    "frontend",
    "public"
);

app.use(
    express.static(publicFolder)
);


// =======================
// LOGIN RATE LIMIT
// =======================

const loginLimiter = rateLimit({

    windowMs: 15 * 60 * 1000,

    max: 10,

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
    .connect(process.env.MONGODB_URI)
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
            required: true
        },

        // =======================
        // STUDENT BRANCH
        // =======================

        branch: {
            type: String,
            default: ""
        },

        // =======================
        // STUDENT YEAR
        // =======================

        year: {
            type: String,
            default: ""
        },

        email: {
            type: String,
            required: true
        },

        projectName: {
            type: String,
            required: true
        },

        aiPrompt: {
            type: String,
            required: true
        },

        fileUrl: {
            type: String,
            required: true
        },

        fileName: {
            type: String,
            required: true
        },

        submittedAt: {
            type: Date,
            default: Date.now
        }

    });


const Submission =
    mongoose.model(
        "Submission",
        submissionSchema
    );


// =======================
// FILEBASE
// =======================

const filebase =
    new S3Client({

        region: "auto",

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
                    .slice(0, index)
                    .trim();

            const value =
                part
                    .slice(index + 1)
                    .trim();

            cookies[key] =
                decodeURIComponent(value);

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

function clearAdminCookie(res) {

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
// CHECK LOGIN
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

        clearAdminCookie(res);

        res.json({

            success: true

        });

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


            res.json({

                success: true,

                submissions

            });

        }

        catch (error) {

            console.log(
                "Submission Error:",
                error.message
            );


            res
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


            res.json({

                success: true,

                count

            });

        }

        catch (error) {

            res
                .status(500)
                .json({

                    success: false,

                    message:
                        "Failed to get count."

                });

        }

    }

);


// =======================
// SAFE DOWNLOAD FILE NAME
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
// DOWNLOAD ZIP
// =======================

app.get(
    "/api/download/:id",

    requireAdmin,

    async (req, res) => {

        try {

            // =======================
            // FIND SUBMISSION
            // =======================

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


            // =======================
            // GET FILEBASE KEY
            // =======================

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


            // =======================
            // DOWNLOAD DEBUG
            // =======================

            console.log(
                "======================="
            );

            console.log(
                "DOWNLOAD DEBUG"
            );

            console.log(
                "Submission ID:",
                req.params.id
            );

            console.log(
                "File URL:",
                submission.fileUrl
            );

            console.log(
                "File Name:",
                submission.fileName
            );

            console.log(
                "Student Name:",
                submission.studentName
            );

            console.log(
                "Branch:",
                submission.branch
            );

            console.log(
                "Year:",
                submission.year
            );

            console.log(
                "Project Name:",
                submission.projectName
            );

            console.log(
                "Bucket:",
                process.env.FILEBASE_BUCKET
            );

            console.log(
                "Key:",
                key
            );

            console.log(
                "======================="
            );


            // =======================
            // GET FILE FROM FILEBASE
            // =======================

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


            // =======================
            // STUDENT DOWNLOAD FILE NAME
            // =======================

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


            // =======================
            // FINAL ZIP NAME
            // =======================

            const fileName =
                `${studentName}_${branch}_${year}_${projectName}.zip`;


            // =======================
            // DOWNLOAD HEADERS
            // =======================

            res.setHeader(
                "Content-Type",
                "application/zip"
            );


            res.setHeader(
                "Content-Disposition",
                `attachment; filename="${fileName.replace(/"/g, "")}"`
            );


            if (
                response.ContentLength
            ) {

                res.setHeader(
                    "Content-Length",
                    response.ContentLength
                );

            }


            // =======================
            // SEND FILE
            // =======================

            if (
                response.Body &&
                typeof response.Body.pipe ===
                "function"
            ) {

                response.Body.pipe(res);

            }

            else {

                const chunks = [];

                for await (
                    const chunk
                    of response.Body
                ) {

                    chunks.push(chunk);

                }


                const buffer =
                    Buffer.concat(chunks);

                res.end(buffer);

            }

        }

        catch (error) {

            console.log(
                "Download Error:",
                error.message
            );


            if (!res.headersSent) {

                return res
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
                await Submission
                    .findById(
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

            console.log(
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
// FILEBASE KEY
// =======================

function getFilebaseKey(fileUrl) {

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


        // Remove only the first /
        // DO NOT remove bucket name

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
// ADMIN PAGE
// =======================

app.get(
    "/admin.html",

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
// 404
// =======================

app.use(
    (req, res) => {

        res
            .status(404)
            .send(
                "Admin page not found."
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

    }
);