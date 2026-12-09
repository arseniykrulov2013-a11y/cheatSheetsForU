"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
var __awaiter = (this && this.__awaiter) || function (thisArg, _arguments, P, generator) {
    function adopt(value) { return value instanceof P ? value : new P(function (resolve) { resolve(value); }); }
    return new (P || (P = Promise))(function (resolve, reject) {
        function fulfilled(value) { try { step(generator.next(value)); } catch (e) { reject(e); } }
        function rejected(value) { try { step(generator["throw"](value)); } catch (e) { reject(e); } }
        function step(result) { result.done ? resolve(result.value) : adopt(result.value).then(fulfilled, rejected); }
        step((generator = generator.apply(thisArg, _arguments || [])).next());
    });
};
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = __importDefault(require("express"));
const path_1 = __importDefault(require("path"));
const multer_1 = __importDefault(require("multer"));
const client_1 = require("@libsql/client");
const mimeTypes = __importStar(require("mime-types"));
const app = (0, express_1.default)();
const port = process.env.PORT || 3000;
const TURSO_URL = "libsql://database-tursobds1234.aws-eu-north-1.turso.io";
const TURSO_TOKEN = "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3OTY4MzU0NDAsImlkIjoiMDFhMjViYWYtY2IwMS03YzFhLThiNTMtYzM2MTZmOWYyNGIxIiwia2lkIjoicDZGeGxKbGFGSF8zWjNoaWdKUV9tV211V2Y1cHFrbkMxRzBreW0ybDMzSSIsInJpZCI6ImRkNTc1OWFiLTg4ODYtNDQzNy1hMWRkLWQ5Y2ZkNzA2NjY4MCJ9.Ga6a5o4_-kDJVx8H2I56_VErBWldwLigH2Mm2BR8F_ZR5qmAsCsmr-wL8GLwhvXA4durY7SRazJGnWiJEBCKDg";
const db = (0, client_1.createClient)({
    url: TURSO_URL,
    authToken: TURSO_TOKEN,
});
const publicPath = path_1.default.join(__dirname, '/public');
const upload = (0, multer_1.default)({ storage: multer_1.default.memoryStorage() });
app.set('view engine', 'ejs');
app.set('views', path_1.default.join(__dirname, 'views'));
app.use(express_1.default.urlencoded({ extended: true }));
app.use(express_1.default.static(publicPath));
app.get('/', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const popular = (yield db.execute('SELECT * FROM sheets ORDER BY id LIMIT 3')).rows;
    res.render('index', { "title": "Cheat sheets for you | Главная страница", "popular": popular });
}));
app.get('/sheets/catalogue', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const sheets = (yield db.execute('SELECT * FROM sheets')).rows;
    res.render('sheets', { "title": "Cheat sheets for you | Каталог шпаргалок", "sheets": sheets });
}));
app.get('/sheets/add', (req, res) => {
    res.render('add_sheet', { "title": "Cheat sheets for you | Добавить шпаргалку" });
});
app.get('/sheets/inspect/:id', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const result = yield db.execute({
        sql: 'SELECT * FROM sheets WHERE id = ?',
        args: [String(req.params.id)],
    });
    const sheet = result.rows;
    res.render('sheet_page', { "title": `Cheat sheets for you | ${sheet[0].name}`, "sheet": sheet });
}));
app.get('/download/file/:id', (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const result = yield db.execute({
        sql: 'SELECT * FROM sheets WHERE id = ?',
        args: [String(req.params.id)],
    });
    const sheet = result.rows;
    const mimeType = mimeTypes.lookup(sheet[0].fileName) || 'application/octet-stream';
    const blob = new Blob([sheet[0].file], { type: mimeType });
    const buffer = Buffer.from(yield blob.arrayBuffer());
    res.setHeader('Content-Type', blob.type || 'application/octet-stream');
    res.setHeader('Content-Disposition', `attachment; filename="${sheet[0].fileName}"`);
    res.send(buffer);
}));
app.post('/submitSheetAdding', upload.single('sheetFile'), (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const file = req.file;
    yield db.execute({
        sql: 'INSERT INTO sheets (name, object, txt, file, fileName) VALUES (?, ?, ?, ?, ?)',
        args: [
            req.body.sheetName,
            req.body.sheetObj,
            req.body.sheetTxt,
            file ? file.buffer : null,
            file ? file.originalname : null,
        ],
    });
    res.redirect('/sheets/add');
}));
app.post("/searchForSheet", (req, res) => __awaiter(void 0, void 0, void 0, function* () {
    const result = yield db.execute({
        sql: 'SELECT * FROM sheets WHERE name LIKE ?',
        args: [String(req.body.sheetSearch)],
    });
    const searched = result.rows[0];
    res.render('sheets', { "title": "Cheat sheets for you | Каталог шпаргалок", "sheets": searched });
}));
app.listen(port, () => {
    console.log(`Server running at http://localhost:${port}`);
});
