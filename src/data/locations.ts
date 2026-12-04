export const PROVINCES = [
  "Punjab", "Sindh", "Khyber Pakhtunkhwa", "Balochistan", "Islamabad Capital Territory", "Azad Jammu & Kashmir", "Gilgit-Baltistan",
] as const;
export type Province = (typeof PROVINCES)[number];

export const CITIES: { name: string; province: Province }[] = [
  { name: "Karachi", province: "Sindh" }, { name: "Hyderabad", province: "Sindh" }, { name: "Sukkur", province: "Sindh" },
  { name: "Lahore", province: "Punjab" }, { name: "Faisalabad", province: "Punjab" }, { name: "Rawalpindi", province: "Punjab" },
  { name: "Multan", province: "Punjab" }, { name: "Gujranwala", province: "Punjab" }, { name: "Sialkot", province: "Punjab" },
  { name: "Bahawalpur", province: "Punjab" }, { name: "Sargodha", province: "Punjab" }, { name: "Gujrat", province: "Punjab" },
  { name: "Islamabad", province: "Islamabad Capital Territory" },
  { name: "Peshawar", province: "Khyber Pakhtunkhwa" }, { name: "Mardan", province: "Khyber Pakhtunkhwa" }, { name: "Abbottabad", province: "Khyber Pakhtunkhwa" },
  { name: "Quetta", province: "Balochistan" }, { name: "Gwadar", province: "Balochistan" },
  { name: "Muzaffarabad", province: "Azad Jammu & Kashmir" }, { name: "Gilgit", province: "Gilgit-Baltistan" },
];

export const provinceOf = (city: string): Province | undefined => CITIES.find((c) => c.name === city)?.province;

/** Pakistani mobile numbers: 03xx-xxxxxxx, +92 3xx xxxxxxx, 923xxxxxxxxx. */
export const isPkMobile = (v: string): boolean => {
  const d = v.replace(/[\s-]/g, "");
  return /^(\+92|0092|92|0)3\d{9}$/.test(d);
};
