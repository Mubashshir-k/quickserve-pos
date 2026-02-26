# How to Deploy QuickServe POS to Vercel

Your project has been successfully augmented to support both **Electron Desktop Development** and **Vercel Web Deployment**. When deployed to Vercel, the POS will run as a web application (fallback to browser printing enabled).

Follow these step-by-step instructions to get your app live on Vercel:

## Step 1: Push your Code to GitHub (or GitLab/Bitbucket)
1. Open your terminal in the `C:\Users\mubas_2410dna\quickserve-pos` directory.
2. Initialize or connect to a Git repository:
   ```bash
   git init
   git add .
   git commit -m "Vercel deployment preparation"
   ```
3. Create a new repository on [GitHub](https://github.com/new).
4. Push your local code to the GitHub repository:
   ```bash
   git remote add origin https://github.com/YOUR_USERNAME/YOUR_REPOSITORY.git
   git branch -M main
   git push -u origin main
   ```

## Step 2: Import your Project into Vercel
1. Go to [Vercel.com](https://vercel.com/) and create an account or log in.
2. From the Vercel Dashboard, click the **"Add New..."** button and select **Project**.
3. Under "Import Git Repository", connect your GitHub account (if you haven't already).
4. Find the `quickserve-pos` repository you just pushed and click **Import**.

## Step 3: Configure Vercel Build Settings
Vercel should automatically detect that this is a **Vite** application.
Ensure the settings match the following:
- **Framework Preset**: Vite
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **Install Command**: `npm install`

*Note: Vercel automatically sets the `VERCEL` environment variable. Our `vite.config.ts` will automatically detect this and switch your asset paths to work properly on the web, while leaving the Electron desktop paths completely intact.*

## Step 4: Deploy!
1. Click the **Deploy** button.
2. Vercel will install your dependencies, run the React Vite build process, and publish your project.
3. Wait for the confetti! Your app will be live at a Vercel-provided URL (e.g., `https://quickserve-pos.vercel.app`).

---

### Important Notes on the Web Version
- The **Clear Data** button on the Revenue Dashboard works perfectly on Vercel.
- Since standard web browsers strictly prohibit raw USB access for security reasons, the **Direct USB Thermal Printing (ESC/POS)** we set up for the desktop app will not execute on Vercel. Instead, pressing "Print Bill" on the web version will safely fallback to standard `window.print()` functionality!
