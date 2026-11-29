# DOSAL KITCHEN — installazione gratuita

Questo progetto è un sito web per una piccola cucina casalinga, con:
- accesso con password condivisa;
- recensioni pubblicate automaticamente;
- voti da 1 a 5 stelle e commenti;
- riepilogo delle medie e ultime recensioni;
- area chef protetta da una seconda password per aggiungere piatti e cancellare recensioni.

## Cosa serve
Un account gratuito Cloudflare e un account GitHub (entrambi gratuiti). Il sito usa Cloudflare Pages Functions + D1. Il piano gratuito è sufficiente per un piccolo gruppo di amici, ma limiti e condizioni dei servizi possono cambiare.

## Installazione guidata (una tantum)

1. Crea un account su https://github.com e uno su https://dash.cloudflare.com
2. Crea un nuovo repository GitHub chiamato `dosal-kitchen` e carica tutti i file di questa cartella mantenendo la struttura (`index.html`, `style.css`, `app.js`, `schema.sql`, cartella `functions/api`).
3. In Cloudflare apri **Workers & Pages → Create → Pages → Connect to Git** e collega il repository.
4. Framework preset: **None**. Build command: lascia vuoto. Build output directory: `/` (oppure `.` se richiesto). Avvia il deploy.
5. In Cloudflare vai su **Workers & Pages → D1 SQL Database → Create database**. Nome consigliato: `dosal-kitchen-db`.
6. Apri il database, vai su **Console**, incolla tutto il contenuto di `schema.sql` e premi Execute.
7. Apri il progetto Pages → **Settings → Functions → D1 database bindings**. Aggiungi un binding:
   - Variable name: `DB`
   - D1 database: `dosal-kitchen-db`
   Salva e fai un nuovo deploy.
8. In **Settings → Variables and Secrets** aggiungi questi tre valori come Secrets:
   - `ACCESS_PASSWORD`: la password che condividerai con gli amici.
   - `ADMIN_PASSWORD`: una password diversa e privata, solo tua.
   - `SESSION_SECRET`: una stringa casuale lunga almeno 32 caratteri, per esempio generata con un password manager. Non condividerla.
   Fai un nuovo deploy dopo aver salvato.

## Uso
- Apri l'indirizzo `https://nome-progetto.pages.dev` e inserisci `ACCESS_PASSWORD`.
- Apri **Area dello chef** in fondo alla pagina e inserisci `ADMIN_PASSWORD`.
- Aggiungi i piatti; per le foto puoi incollare un link HTTPS a un'immagine già online.
- Gli amici entrano con la password condivisa e inviano le recensioni: saranno visibili automaticamente.

## Importante
- Le recensioni sono accessibili solo dopo l'accesso con la password. La password condivisa è un accesso comune, quindi chiunque la conosca può entrare e pubblicare recensioni.
- Non usare la stessa password per l'area chef e per il sito.
- Il sito non raccoglie email né richiede account personali.
- Questa cartella è il progetto pronto da pubblicare; non è ancora online finché non completi i passaggi Cloudflare e configuri i tre Secrets e il database.
