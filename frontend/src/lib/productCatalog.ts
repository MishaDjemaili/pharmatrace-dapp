export type ProductPreset = {
  id: number;
  batchName: string;
  metadataHash: string;
  category: string;
};

export const productCatalog: ProductPreset[] = [
  {
    id: 101,
    batchName: "Paracetamol 500mg Batch A102",
    metadataHash: "QmPharmaTraceParacetamolA102",
    category: "Analgesic",
  },
  {
    id: 102,
    batchName: "Ibuprofen 200mg Batch B204",
    metadataHash: "QmPharmaTraceIbuprofenB204",
    category: "Anti-inflammatory",
  },
  {
    id: 103,
    batchName: "Amoxicillin 250mg Batch C018",
    metadataHash: "QmPharmaTraceAmoxicillinC018",
    category: "Antibiotic",
  },
  {
    id: 104,
    batchName: "Metformin 850mg Batch D311",
    metadataHash: "QmPharmaTraceMetforminD311",
    category: "Diabetes",
  },
  {
    id: 105,
    batchName: "Omeprazole 20mg Batch E741",
    metadataHash: "QmPharmaTraceOmeprazoleE741",
    category: "Gastrointestinal",
  },
  {
    id: 106,
    batchName: "Cetirizine 10mg Batch F220",
    metadataHash: "QmPharmaTraceCetirizineF220",
    category: "Antihistamine",
  },
  {
    id: 107,
    batchName: "Aspirin 75mg Batch G908",
    metadataHash: "QmPharmaTraceAspirinG908",
    category: "Cardiovascular",
  },
  {
    id: 108,
    batchName: "Salbutamol Inhaler Batch H114",
    metadataHash: "QmPharmaTraceSalbutamolH114",
    category: "Respiratory",
  },
  {
    id: 109,
    batchName: "Atorvastatin 20mg Batch J441",
    metadataHash: "QmPharmaTraceAtorvastatinJ441",
    category: "Cholesterol",
  },
  {
    id: 110,
    batchName: "Vitamin D3 Batch K552",
    metadataHash: "QmPharmaTraceVitaminD3K552",
    category: "Supplement",
  },
  {
    id: 111,
    batchName: "Insulin Pen Batch L901",
    metadataHash: "QmPharmaTraceInsulinL901",
    category: "Diabetes",
  },
  {
    id: 112,
    batchName: "Losartan 50mg Batch M321",
    metadataHash: "QmPharmaTraceLosartanM321",
    category: "Hypertension",
  },
];