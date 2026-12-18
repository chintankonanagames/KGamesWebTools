// C3 Template Board — configuration
//
// 1. Leave `firebase: null` to try the board in DEMO mode (data stays in this browser only).
// 2. To share it with the team, paste your Firebase web config below (see README.md).
//    Make sure it includes `databaseURL` — that's the Realtime Database the board uses.
//
// The Firebase web config is NOT a secret; it's fine to commit and deploy it.

window.BOARD_CONFIG = {
  firebase: {
    apiKey: "AIzaSyDbSTie1Sp4GPJvz73Pol0-HUgysPDpmpU",
    authDomain: "c3board.firebaseapp.com",
    databaseURL: "https://c3board-default-rtdb.firebaseio.com",
    projectId: "c3board",
    storageBucket: "c3board.firebasestorage.app",
    messagingSenderId: "1084143720818",
    appId: "1:1084143720818:web:4ad62a3b02a125b9fe25eb",
  },

  // Example:
  // firebase: {
  //   apiKey: "AIza...",
  //   authDomain: "your-project.firebaseapp.com",
  //   databaseURL: "https://your-project-default-rtdb.europe-west1.firebasedatabase.app",
  //   projectId: "your-project",
  //   appId: "1:1234567890:web:abcdef",
  // },

  // Where the board lives inside the database. Change it to run a second board on the same project.
  rootPath: "board",
};
