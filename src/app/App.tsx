import { GamePage, MainPage } from '@pages'
import { AppRoute, Route, Switch } from '@shared'

const App: FC = () => (
  <Switch>
    <Route path={AppRoute.Game} component={GamePage} />
    <Route path={AppRoute.Main} component={MainPage} />
  </Switch>
)

export default App
