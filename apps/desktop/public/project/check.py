def evaluate(choice, gaze, winner, status):
    if status == "timeout":
        return None, None
    return choice == gaze, choice == winner

def better(choice, side, probability):
    if not choice or probability == 0.5:
        return None
    if probability > 0.5:
        return choice == side
    return choice != side
