import { demoRestaurants } from '@latshop/shared';

const printDemoSeed = (): void => {
  console.info(JSON.stringify(demoRestaurants, null, 2));
  console.info(
    'Fixtures de démonstration prêtes. Leur insertion Mongo sera branchée aux modèles du catalogue en M2.',
  );
};

printDemoSeed();
