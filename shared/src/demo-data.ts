export interface DemoDish {
  name: string;
  price: number;
  available: boolean;
}

export interface DemoRestaurant {
  name: string;
  cuisine: string;
  dishes: DemoDish[];
}

export const demoRestaurants: DemoRestaurant[] = [
  {
    name: 'Chez Mado',
    cuisine: 'Cuisine camerounaise',
    dishes: [
      { name: 'Ndolé au plantain', price: 3500, available: true },
      { name: 'Poulet DG', price: 5000, available: true },
    ],
  },
];
