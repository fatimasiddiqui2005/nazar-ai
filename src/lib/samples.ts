export interface SampleDemoPhoto {
  id: "pothole" | "open-trash" | "exposed-wires";
  label: string;
  subtitle: string;
  imageUrl: string;
  defaultLocation: string;
  defaultComplainantName: string;
  defaultComplainantEmail: string;
  defaultComplainantPhone: string;
  defaultUserDescription: string;
}

export const SAMPLE_DEMO_PHOTOS: SampleDemoPhoto[] = [
  {
    id: "pothole",
    label: "Pothole",
    subtitle: "Road Damage (NHA / RDA)",
    imageUrl: "/samples/pothole.jpg",
    defaultLocation: "GT Road near UET Taxila",
    defaultComplainantName: "Ali Khan",
    defaultComplainantEmail: "ali.khan@example.com",
    defaultComplainantPhone: "0300-1234567",
    defaultUserDescription:
      "Deep water-logged crater has damaged several motorcycles and slows down university buses every morning.",
  },
  {
    id: "open-trash",
    label: "Open Trash",
    subtitle: "Sanitation (TMA / RWMC)",
    imageUrl: "/samples/open-trash.jpg",
    defaultLocation: "Museum Road, Taxila Cantt",
    defaultComplainantName: "Sana Tariq",
    defaultComplainantEmail: "sana.tariq@example.com",
    defaultComplainantPhone: "0321-9876543",
    defaultUserDescription:
      "Municipal waste has not been collected for five days and is blocking the walkway near residential houses.",
  },
  {
    id: "exposed-wires",
    label: "Exposed Wires",
    subtitle: "Power Hazard (IESCO)",
    imageUrl: "/samples/exposed-wires.jpg",
    defaultLocation: "Faisal Shaheed Road, Main Bazaar Taxila",
    defaultComplainantName: "Hamza Raza",
    defaultComplainantEmail: "hamza.raza@example.com",
    defaultComplainantPhone: "0333-4567890",
    defaultUserDescription:
      "This transformer wire has been sparking near the school gate since yesterday morning and hangs dangerously low.",
  },
];
