import express, { Request, Response, NextFunction, ErrorRequestHandler } from 'express';
import path from 'path';
import multer from 'multer';
import { createClient } from "@libsql/client";
import * as mimeTypes from 'mime-types';

const app = express();
const port = process.env.PORT || 3000;
const TURSO_URL = "libsql://database-tursobds1234.aws-eu-north-1.turso.io"
const TURSO_TOKEN = "eyJhbGciOiJFZERTQSIsInR5cCI6IkpXVCJ9.eyJhIjoicnciLCJpYXQiOjE3OTY4MzU0NDAsImlkIjoiMDFhMjViYWYtY2IwMS03YzFhLThiNTMtYzM2MTZmOWYyNGIxIiwia2lkIjoicDZGeGxKbGFGSF8zWjNoaWdKUV9tV211V2Y1cHFrbkMxRzBreW0ybDMzSSIsInJpZCI6ImRkNTc1OWFiLTg4ODYtNDQzNy1hMWRkLWQ5Y2ZkNzA2NjY4MCJ9.Ga6a5o4_-kDJVx8H2I56_VErBWldwLigH2Mm2BR8F_ZR5qmAsCsmr-wL8GLwhvXA4durY7SRazJGnWiJEBCKDg"
const db = createClient({
  url: TURSO_URL,
  authToken: TURSO_TOKEN,
});
const publicPath = path.join(__dirname, '/public');
const upload = multer({ storage: multer.memoryStorage() });

interface CheatSheet {
  id: number;
  name: string;
  object: string;
  txt: string;
  file: Blob;
  fileName: string;
}


app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

app.use(express.urlencoded({ extended: true }));
app.use(express.static(publicPath));


app.get('/', async (req: Request, res: Response) => {
  const popular = (await db.execute('SELECT * FROM sheets ORDER BY id LIMIT 3')).rows as unknown as CheatSheet[];
  res.render('index',  {"title":"Cheat sheets for you | Главная страница", "popular":popular});
});

app.get('/sheets/catalogue', async (req: Request, res: Response) => {
  const sheets = (await db.execute('SELECT * FROM sheets')).rows as unknown as CheatSheet[];
  res.render('sheets',  {"title":"Cheat sheets for you | Каталог шпаргалок", "sheets":sheets});
});

app.get('/sheets/add', (req: Request, res: Response) => {
  res.render('add_sheet',  {"title":"Cheat sheets for you | Добавить шпаргалку"});
});

app.get('/sheets/inspect/:id', async (req: Request, res: Response) => {
  const result = await db.execute({
    sql: 'SELECT * FROM sheets WHERE id = ?',
    args: [String(req.params.id)],
  });
  const sheet = result.rows as unknown as CheatSheet[];
  res.render('sheet_page',  {"title":`Cheat sheets for you | ${sheet[0].name}`, "sheet":sheet});
});

app.get('/download/file/:id', async (req:Request, res:Response) => {
  const result = await db.execute({
    sql: 'SELECT * FROM sheets WHERE id = ?',
    args: [String(req.params.id)],
  });
  const sheet = result.rows as unknown as CheatSheet[];

  const mimeType = mimeTypes.lookup(sheet[0].fileName) || 'application/octet-stream';
  const blob = new Blob([sheet[0].file], { type: mimeType });

  const buffer = Buffer.from(await blob.arrayBuffer());

  res.setHeader('Content-Type', blob.type || 'application/octet-stream');
  res.setHeader(
    'Content-Disposition',
    `attachment; filename="${sheet[0].fileName}"` 
  );

  res.send(buffer)
})


app.post('/submitSheetAdding', upload.single('sheetFile'), async (req: Request, res: Response) => {
    const file = req.file as Express.Multer.File | undefined;
    await db.execute({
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
});

app.post("/searchForSheet", async (req: Request, res: Response) => {
  const result = await db.execute({
    sql: 'SELECT * FROM sheets WHERE name LIKE ?',
    args: [String(req.body.sheetSearch)],
  });
  const searched = result.rows[0] as unknown as CheatSheet[];
  res.render('sheets',  {"title":"Cheat sheets for you | Каталог шпаргалок", "sheets":searched});
})

app.listen(port, () => {
  console.log(`Server running at http://localhost:${port}`);
});

export default app;