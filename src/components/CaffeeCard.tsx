
import {
    Image,
    StyleSheet,
    Text,
    TouchableOpacity,
    View,
} from 'react-native';

interface CoffeeCardProps {
  name: string;
  description: string;
  price: number;
  image: any;
  onPress?: () => void;
}

export default function CaffeeCard({
  name,
  description,
  price,
  image,
  onPress,
}: CoffeeCardProps) {
  return (
    <View style={styles.card}>

      <Image
        source={image}
        style={styles.image}
      />

      <View style={styles.content}>

        <Text style={styles.name}>
          {name}
        </Text>

        <Text style={styles.description}>
          {description}
        </Text>

        <View style={styles.footer}>

          <Text style={styles.price}>
            ₱{price.toFixed(2)}
          </Text>

          <TouchableOpacity
            style={styles.button}
            onPress={onPress}
          >
            <Text style={styles.buttonText}>
              +
            </Text>
          </TouchableOpacity>

        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#2A1B15',
    borderRadius: 18,
    overflow: 'hidden',
    width: 165,
    margin: 8,
    borderWidth: 1,
    borderColor: '#51382B',
  },

  image: {
    width: '100%',
    height: 125,
    resizeMode: 'cover',
  },

  content: {
    padding: 12,
  },

  name: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  description: {
    color: '#B9A99F',
    fontSize: 11,
    marginTop: 5,
  },

  footer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 14,
  },

  price: {
    color: '#D9A066',
    fontSize: 16,
    fontWeight: 'bold',
  },

  button: {
    backgroundColor: '#C47A43',
    width: 32,
    height: 32,
    borderRadius: 10,
    justifyContent: 'center',
    alignItems: 'center',
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 23,
    fontWeight: 'bold',
  },
});
