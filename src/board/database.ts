const USER_INFO: Liveblocks["UserMeta"][] = [
  {
    id: "florent.syla@example.com",
    info: {
      name: "Florent Syla",
      color: "#D583F0",
      avatar: "https://liveblocks.io/avatars/avatar-1.png",
    },
  },
  {
    id: "jonah.bruning@example.com",
    info: {
      name: "Jonah Brüning",
      color: "#F08385",
      avatar: "https://liveblocks.io/avatars/avatar-2.png",
    },
  },
  {
    id: "leonardo.neves.schaden@example.com",
    info: {
      name: "Leonardo Neves Schaden",
      color: "#F0D885",
      avatar: "https://liveblocks.io/avatars/avatar-3.png",
    },
  },
  {
    id: "luca-finn.algner@example.com",
    info: {
      name: "Luca-Finn Algner",
      color: "#85EED6",
      avatar: "https://liveblocks.io/avatars/avatar-4.png",
    },
  },
  {
    id: "willem.kunze@example.com",
    info: {
      name: "Willem Kunze",
      color: "#85BBF0",
      avatar: "https://liveblocks.io/avatars/avatar-5.png",
    },
  },
];

export function getRandomUser() {
  return USER_INFO[Math.floor(Math.random() * 10) % USER_INFO.length];
}

export function getUser(id: string) {
  return USER_INFO.find((u) => u.id === id) || null;
}

export function getUsers() {
  return USER_INFO;
}
