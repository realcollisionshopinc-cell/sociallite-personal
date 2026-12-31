# SocialLite Personal

A free, self-hosted take on SocialLite for iPhone. It has two halves:

- **The launcher**, a web app on your Home Screen. It asks why you are opening an app, times the session, tracks your day and locks at bedtime.
- **Two Safari scripts** that clean up instagram.com and tiktok.com and enforce the timer there.

**Launcher address:** https://realcollisionshopinc-cell.github.io/sociallite-personal/

Everything is stored on your phone. Nothing is sent to a server.

## Morning checklist

You need iOS 17 or later. Do all of this in Safari, not Chrome.

### 1. Add the launcher to your Home Screen

1. Open the launcher address above in Safari.
2. Tap **Share**, then **Add to Home Screen**, then **Add**.
3. From now on, open it from that icon. The icon and the Safari page keep separate settings and history.

### 2. Install the Userscripts extension

1. Install [Userscripts](https://apps.apple.com/app/userscripts/id1463298887) from the App Store. It is free.
2. Open it once so it can create its scripts folder.
3. Open **Settings > Apps > Safari > Extensions** (on iOS 17: **Settings > Safari > Extensions**).
4. Tap **Userscripts**, turn it on, and set **instagram.com** and **tiktok.com** to **Allow**. If they are not listed yet, Safari asks the first time you visit each site. Choose **Always Allow**.

### 3. Load the two scripts

1. Open the [Instagram script](https://realcollisionshopinc-cell.github.io/sociallite-personal/instagram-clean.user.js) in Safari.
2. Tap the extensions button in the address bar, tap **Userscripts**, then tap the install prompt.
3. Do the same with the [TikTok script](https://realcollisionshopinc-cell.github.io/sociallite-personal/tiktok-clean.user.js).

If no install prompt appears, save the two files into the Userscripts folder with the Files app instead.

### 4. Sign in and try it

1. Sign in to instagram.com and tiktok.com in Safari.
2. Open the launcher, tap **Instagram > Messages**, and give a reason.
3. Instagram should open in Safari with a small countdown at the top and no Reels tab. If you see the countdown, the script is working.
4. In the launcher, go to **Settings** and tap **Both are installed**.

### 5. Remove the real apps

Delete the Instagram and TikTok apps, or at least move them off your Home Screen. The scripts only work in Safari, and an installed app can take over links to its site.

### 6. Optional: icons that skip the launcher

1. Open **Shortcuts**, tap **+**, and add the **Open URLs** action.
2. Paste one of these addresses:
   - Instagram messages: `https://www.instagram.com/direct/inbox/`
   - Instagram following: `https://www.instagram.com/?variant=following`
   - TikTok inbox: `https://www.tiktok.com/inbox`
   - TikTok following: `https://www.tiktok.com/following`
3. Name it, tap the arrow beside the name, and choose **Add to Home Screen**.

These skip the reason prompt, timer and usage tracking. With strict mode on, the scripts block them until you start a session from the launcher.

## What each part does

| SocialLite feature | Here |
| --- | --- |
| Hide Reels, Explore, suggested posts and ads | Instagram script |
| Watch a shared Reel without the next one | Instagram script |
| DMs only | Launcher and both scripts |
| Hide the whole feed, Stories, comments or post search | Launcher settings, off by default |
| TikTok without For You, Discover, LIVE and recommendations | TikTok script |
| Session timer, daily limits, scroll reminders | Launcher and both scripts |
| Sleep Mode with wind-down and morning buffer | Downtime in the launcher, also enforced by the scripts |
| Hard Mode | Strict mode: locks settings, and needs a minute's wait and a typed sentence to leave |
| Grayscale | Launcher and both scripts |
| Daily and weekly time, hours saved | Stats tab |

On Instagram, search lives on the Explore page on phones. That tab stays so you can search, and the grid of recommendations is hidden. Instagram Home shows Stories and a button to your Following feed.

### What a web app cannot do

- Block or redirect the real Instagram and TikTok apps. Apple's own **Settings > Screen Time** can limit them.
- Send message notifications, show widgets, or put a countdown in the Dynamic Island.
- Play the time's-up sound while you are in Safari. The script shows the time's-up screen there, and the launcher plays the sound if it is open or when you return.

## Good to know

- **Settings reach the scripts when you launch.** After changing a setting, open the site from the launcher once.
- **Forever sessions have no countdown.** They run until you tap **I'm done**, so tap it when you finish or your stats keep counting. Downtime and daily limits still end them.
- **Usage is an estimate.** It counts from launch until you tap **I'm done** or the timer ends.
- **TikTok's phone site is limited.** If chats do not open in the inbox, tap the page menu in the address bar and choose **Request Desktop Website**.
- **Sites change.** If something you hid comes back, Instagram or TikTok changed its page and the script needs an update.
- **Labels are matched in English.** Ads and suggested posts are recognized by words such as "Ad" and "Suggested for you".

## Updating

The live site is served from the `gh-pages` branch, which holds the same files as `main`. To serve it from `main` instead, open the repository on GitHub, go to **Settings > Pages**, set the branch to `main` and the folder to `/ (root)`, and save. After that, pushing to `main` updates the launcher. Until then, push changes to `gh-pages` too.

Scripts do not update themselves: delete the old one from the Userscripts folder and install it again.

This is a personal project and is not affiliated with SocialLite, Instagram or TikTok.
