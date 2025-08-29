import { registerRootComponent } from 'expo';
import { Text, View } from 'react-native';

function BasicApp() {
  return (
    <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', backgroundColor: 'white' }}>
      <Text style={{ fontSize: 20, color: 'black' }}>Basic Test</Text>
    </View>
  );
}

registerRootComponent(BasicApp);