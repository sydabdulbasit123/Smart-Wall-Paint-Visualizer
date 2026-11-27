import { useEffect, useState } from "react";
import { useDispatch } from "react-redux";
import { getcurrentuser } from "../services/auth.service";
import { setUserData } from "../Redux/UserSclice";

// Store the plain user object ({ _id, name, email, ... }) in Redux.
// Login/Register dispatch the same shape, so every page reads state.user.userData directly.
const useGetCurrentUser = () => {
  const dispatch = useDispatch();
  const [checked, setChecked] = useState(false);

  useEffect(() => {
    const fetchUser = async () => {
      try {
        const response = await getcurrentuser();
        dispatch(setUserData(response.userdata));
      } catch {
        dispatch(setUserData(null));
      } finally {
        setChecked(true);
      }
    };

    fetchUser();
  }, [dispatch]);

  return checked;
};

export default useGetCurrentUser;
