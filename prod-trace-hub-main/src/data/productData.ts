// Product hierarchy for the production system
export interface Product {
  id: string;
  name: string;
  lineId: string;
}

export interface ProductionLine {
  id: string;
  name: string;
  products: Product[];
}

export const productionLines: ProductionLine[] = [
  {
    id: "controller",
    name: "Controller Line",
    products: [
      { id: "v1-main", name: "V1 Main", lineId: "controller" },
      { id: "v3-main", name: "V3 Main", lineId: "controller" },
      { id: "i4-main", name: "I4 Main", lineId: "controller" },
      { id: "p4-main", name: "P4 Main", lineId: "controller" },
      { id: "v1-display", name: "V1 Display", lineId: "controller" },
      { id: "i4-display", name: "i4 Display", lineId: "controller" },
      { id: "v2-display", name: "V2 Display", lineId: "controller" },
      { id: "p4-display", name: "P4 Display", lineId: "controller" },
      { id: "wac-power-pcba", name: "WAC POWER PCBA", lineId: "controller" },
      { id: "wac-display-pcba", name: "WAC DISPLAY PCBA", lineId: "controller" },
      { id: "wac-heatcool-power-pcba", name: "WAC HeatCool POWER PCBA", lineId: "controller" },
      { id: "wac-heatcool-display-pcba", name: "WAC HeatCool Display PCBA", lineId: "controller" },
      { id: "havells-main", name: "HAVELLS Main", lineId: "controller" },
      { id: "havells-display", name: "HAVELLS DISPLAY", lineId: "controller" },
      { id: "timer-relay-pcba", name: "Timer Relay  PCBA", lineId: "controller" },
      { id: "timer-display-pcba", name: "Timer Display  PCBA", lineId: "controller" },
      { id: "thimble-pcba", name: "Thimble PCBA", lineId: "controller" },
      { id: "i1-main", name: "i1 main", lineId: "controller" },
    ]
  },
  {
    id: "stabilizer",
    name: "Stabilizer Line",
    products: [
      { id: "ref-wp1005-pcba", name: "REF WP1005 PCBA", lineId: "stabilizer" },
      { id: "ref-wp1204-pcba", name: "REF WP1204 PCBA", lineId: "stabilizer" },
      { id: "ref140-pcba", name: "REF140 PCBA", lineId: "stabilizer" },
      { id: "display-pcb-ac-stab-abov", name: "Display PCB AC Stab ABOV", lineId: "stabilizer" },
      { id: "1340-relay-pcb", name: "1340 Relay PCB", lineId: "stabilizer" },
      { id: "1540-relay-pcba", name: "1540 Relay PCBA", lineId: "stabilizer" },
      { id: "1440-relay-pcba", name: "1440 Relay PCBA", lineId: "stabilizer" },
      { id: "1740-pcba", name: "1740 PCBA", lineId: "stabilizer" },
    ]
  },
  {
    id: "fan",
    name: "Fan Line",
    products: [
      { id: "havells-induction-octet-fan-pcba", name: "Havells Induction octet  Fan PCBA", lineId: "fan" },
      { id: "havells-bldc-efficincia-fan", name: "Havells BLDC  Efficincia Fan", lineId: "fan" },
      { id: "havells-bldc-efficincia-fan-control", name: "Havells BLDC  Efficincia Fan control", lineId: "fan" },
      { id: "havells-octet-led-pcba", name: "Havells Octet LED PCBA", lineId: "fan" },
      { id: "all-weather-fan-main", name: "All weather fan Main", lineId: "fan" },
      { id: "all-weather-fan-driver", name: "All weather fan driver", lineId: "fan" },
      { id: "all-weather-led", name: "All weather LED", lineId: "fan" },
      { id: "lumeano-led", name: "Lumeano LED", lineId: "fan" },
      { id: "lumeno-main-pcb", name: "Lumeno Main PCB", lineId: "fan" },
    ]
  },
  {
    id: "cooktop",
    name: "Cooktop Line",
    products: [
      { id: "induction-1600w", name: "Induction Cooktop 1600W", lineId: "cooktop" },
      { id: "induction-2000w", name: "Induction Cooktop 2000W", lineId: "cooktop" },
      { id: "induction-2200w", name: "Induction Cooktop 2200W", lineId: "cooktop" },
      { id: "infrared-cooktop", name: "Infrared Cooktop", lineId: "cooktop" },
    ]
  }
];

export const getProductsByLineId = (lineId: string): Product[] => {
  const line = productionLines.find(l => l.id === lineId);
  return line ? line.products : [];
};

export const getProductById = (productId: string): Product | undefined => {
  for (const line of productionLines) {
    const product = line.products.find(p => p.id === productId);
    if (product) return product;
  }
  return undefined;
};

export const getLineById = (lineId: string): ProductionLine | undefined => {
  return productionLines.find(l => l.id === lineId);
};

const slugify = (text: string): string => {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-");
};

export const addProduct = (lineId: string, productName: string): Product | undefined => {
  const line = productionLines.find(l => l.id === lineId);
  if (!line) return undefined;

  let baseId = slugify(productName);
  if (!baseId) baseId = `product-${Date.now()}`;

  let uniqueId = baseId;
  let counter = 1;
  while (line.products.some(p => p.id === uniqueId)) {
    uniqueId = `${baseId}-${counter++}`;
  }

  const newProduct: Product = { id: uniqueId, name: productName, lineId };
  line.products.push(newProduct);
  return newProduct;
};